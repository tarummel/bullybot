import { Client, Events, GatewayDispatchEvents, GatewayVoiceServerUpdateDispatchData, GatewayVoiceStateUpdateDispatchData, Guild, Snowflake, Status, VoiceBasedChannel, VoiceChannel } from "discord.js";
import { joinVoiceChannel, DiscordGatewayAdapterLibraryMethods, DiscordGatewayAdapterCreator, entersState, VoiceConnectionStatus, VoiceConnection, StreamType, createAudioResource, createAudioPlayer, AudioPlayerStatus, AudioPlayer } from "@discordjs/voice";
// eslint-disable-next-line @typescript-eslint/no-require-imports -- ytdl-core's types use `export =`, and `import = require` is the form that compiles with or without esModuleInterop
import ytdl = require("@distube/ytdl-core");
import helpers from "./helpers";
import axios from "axios";
import { config } from "./config";

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- for the queue limit that is commented out in addToQueue()
const MAX_QUEUED_VIDEOS = 20;
const IDLE_TIMEOUT = 15 * 60 * 1000;

type Video = {
    author: string,
    title: string,
    description: string,
    url: string,
    channelId: string,
    videoId: string,
}

type GuildQueue = {
    guildId: string,
    voiceChannel: VoiceChannel | undefined,
    voiceConnection: VoiceConnection | undefined,
    player: AudioPlayer | undefined,
    currentVideo: Video | undefined,
    queue: Video[],
    autoplayEnabled: boolean,
    timeout: NodeJS.Timeout | undefined,
}

const queues = new Map<string, GuildQueue>();

const adapters = new Map<Snowflake, DiscordGatewayAdapterLibraryMethods>();
const trackedClients = new Set<Client>();
const trackedShards = new Map<number, Set<Snowflake>>();

class YoutubeManagerSingleton {

    //////////////////////////////////////
    // discord slash command actions
    //////////////////////////////////////
    async join(guildId: string, channel: VoiceChannel) {
        const queue = this._getOrCreateQueue(guildId);
        queue.voiceConnection = await this._connect(channel);
        queue.voiceChannel = channel;
    }

    disconnect(guildId: string) {
        const queue = queues.get(guildId);
        if (queue) {
            queue.voiceConnection?.destroy();
            queues.delete(guildId);
        }
    }

    async play(guildId: string, voiceChannel: VoiceChannel, keyworksOrUrl: string) {
        const video = await this.getVideoMetaData(keyworksOrUrl);
        if (!video) {
            return;
        }
        await this.playVideo(guildId, voiceChannel, video);
    }

    async playVideo(guildId: string, voiceChannel: VoiceChannel, video: Video) {
        const queue = this._getOrCreateQueue(guildId);

        if (!queue.voiceConnection) {
            queue.voiceConnection = await this._connect(voiceChannel);
            // idk
            if (!queue.voiceConnection) {
                return;
            }
            queue.voiceChannel = voiceChannel;
        }

        if (!queue.player) {
            queue.player = createAudioPlayer();
            queue.voiceConnection.subscribe(queue.player);

            queue.player.on(AudioPlayerStatus.Idle, () => {
                queue.currentVideo = undefined;

                const timeout: ReturnType<typeof setTimeout> = setTimeout(() => {
                    this.disconnect(guildId);
                }, IDLE_TIMEOUT);
                queue.timeout = timeout;

                if (queue.autoplayEnabled && queue.queue.length) {
                    this._playNextInQueue(queue);
                }
            });

            // queue.player.on(AudioPlayerStatus.Playing, () => {});
            // queue.player.on(AudioPlayerStatus.Paused, () => {});

            queue.player.on("error", (e: any) => {
                console.log("AudioPlayer error raw:", e);
                // console.log("AudioPlayer error:", helpers.getErrorMessage(e));
            });
        }

        if (queue.timeout) {
            clearTimeout(queue.timeout);
            queue.timeout = undefined;
        }

        const resource = await this._getPlayableAudioResource(video.url);
        queue.currentVideo = video;

        try {
            queue.player.play(resource);
        } catch (e: any) {
            console.error("Something went wrong when trying to play", e);
        }
    }

    start(guildId: string) {
        const queue = queues.get(guildId);
        if (queue && queue.player) {
            if (queue.player.state.status === AudioPlayerStatus.Idle && queue.queue.length) {
                this._playNextInQueue(queue);
            } else if (queue.player.state.status === AudioPlayerStatus.Paused) {
                queue.player.unpause();
            }
        }
    }

    stop(guildId: string) {
        const queue = queues.get(guildId);
        if (queue) {
            queue.currentVideo = undefined;
            queue.player?.stop();
        }        
    }

    pause(guildId: string) {
        const queue = queues.get(guildId);
        if (queue && queue.player) {
            if (queue.player.state.status === AudioPlayerStatus.Playing) {
                queue.player.pause(true);
            } else if (queue.player.state.status === AudioPlayerStatus.Paused) {
                queue.player.unpause();
            }
        }  
    }

    skip(guildId: string) {
        const queue = queues.get(guildId);
        if (!queue) {
            return;
        }

        if (queue.queue.length == 0) {
            queue.currentVideo = undefined;
            queue.player?.stop();
        } else if (queue.queue.length) {
            this._playNextInQueue(queue);
        }
    }

    async addToQueue(guild: Guild, keyworksOrUrl: string) {
        const queue = this._getOrCreateQueue(guild.id);
        // if (queue.queue.length > MAX_QUEUED_VIDEOS) {
        //     return;
        // }
        const video = await this.getVideoMetaData(keyworksOrUrl);
        if (!video) {
            return;
        }
        queue.queue.push(video);
        return video;
    }

    removeAtQueue(guild: Guild, index: number) {
        const queue = this._getOrCreateQueue(guild.id);
        if (queue.queue.length >= index) {
            const old = queue.queue[index];
            queue.queue.splice(index - 1, 1);
            return old;
        }
        return null;
    }    

    getQueuedVideos(guildId: string) {
        const queue = queues.get(guildId);
        if (queue) {
            return queue.queue;
        }
        return null;
    }

    clearQueue(guildId: string) {
        const queue = queues.get(guildId);
        if (queue) {
            queue.queue = [];
        }
    }

    shuffleQueue(guildId: string) {
        const queue = queues.get(guildId);
        if (queue && queue.queue.length) {
            queue.queue = this._fisherYatesShuffle(queue.queue);
        }
    }

    getCurrentlyPlaying(guildId: string) {
        const queue = queues.get(guildId);
        if (queue && queue.currentVideo) {
            return queue.currentVideo;
        }
        return null;
    }

    setAutoPlay(guildId: string, autoplayFlag: boolean) {
        const queue = this._getOrCreateQueue(guildId);
        queue.autoplayEnabled = autoplayFlag;
    }

    // async _videoKeywordSearch(keywords: string): Promise<Video | null> {

    //     const response = await axios.get("https://www.googleapis.com/youtube/v3/search", {
    //         headers: {
    //             // Authorization: `Bearer [${config.YOUTUBE_ACCESS_KEY}]`,
    //             Accept: "application/json",
    //         },
    //         params: {
    //             part: "snippet",
    //             maxResults: 1,
    //             q: encodeURIComponent(keywords),
    //             safeSearch: "none",
    //             type: "video",
    //             eventType: "completed",
    //             prettyPrint: true,
    //             key: config.YOUTUBE_API_KEY,
    //         },
    //     })

    //     if (!response.data.items || response.data.items.length < 1) {
    //         return null;
    //     }

    //     const item = response.data.items[0];
    //     const { videoId } = item.id;
    //     const { title, description, channelId, channelTitle } = item.snippet;
    //     const video: Video = {
    //         url: "https://www.youtube.com/watch?v=" + videoId,
    //         title,
    //         author: channelTitle,
    //         description,
    //         channelId,
    //         videoId,
    //     };

    //     return video;
    // }

    async _searchByUrl(url: string): Promise<Video | null> {
        let videoId;
        if (url.includes("youtu.be/")) {
            videoId = url.split("youtu.be/")[1];
        } else {
            videoId = url.split("?v=")[1];
        }

        if (url.includes("&list=")) {
            videoId = videoId.split("&list=")[0];
        } else if (url.includes("?si=")) {
            videoId = videoId.split("?si=")[0];
        }

        const response = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
            headers: {
                // Authorization: `Bearer [${config.YOUTUBE_ACCESS_KEY}]`,
                Accept: "application/json",
            },
            params: {
                part: "snippet",
                id: videoId,
                // prettyPrint: true,
                maxResults: 1,
                safeSearch: "none",
                type: "video",
                eventType: "completed",
                key: config.YOUTUBE_API_KEY,
            },
        });

        if (!response.data.items || response.data.items.length < 1) {
            return null;
        }

        const item = response.data.items[0];
        const { title, description, channelId, channelTitle } = item.snippet;
        const video: Video = {
            url: "https://www.youtube.com/watch?v=" + videoId,
            title,
            author: channelTitle,
            description,
            channelId,
            videoId,
        };

        return video;
    }

    async getVideoMetaData(keywordsOrUrl: string) {
        if (!config.isYoutubeAPIAvailable) {
            console.warn("No Youtube API Key! Skipping search for " + keywordsOrUrl);
            return null;
        }

        return await this._searchByUrl(keywordsOrUrl);

        // if (keywordsOrUrl.includes("youtube.com/") || keywordsOrUrl.includes("youtu.be/")) {
        //     return await this._searchByUrl(keywordsOrUrl);
        // }
        // return await this._videoKeywordSearch(keywordsOrUrl);
    }

    /////////////////////////////////////////
    // internal helpers
    /////////////////////////////////////////
    async _connect(channel: VoiceBasedChannel) {
        const conn = joinVoiceChannel({
            guildId: channel.guild.id,
            channelId: channel.id,
            adapterCreator: this.createDiscordJSAdapter(channel),
            selfDeaf: false,
        });

        try {
            await entersState(conn, VoiceConnectionStatus.Ready, 30_000);
            return conn;
        } catch (error: any) {
            conn.destroy();
            console.log("Connection ready state error:", helpers.getErrorMessage(error));
        }
    }

    async _getPlayableAudioResource(url: string) {
        const stream = ytdl(url, {
            quality: "highestaudio",
            filter: "audioonly",
            dlChunkSize: 1024 * 1024,
        });
        const resource = createAudioResource(stream, {
            inputType: StreamType.WebmOpus,
        });

        return resource;
    }

    async _playAudio(queue: GuildQueue, video: Video) {
        const resource = await this._getPlayableAudioResource(video.url);
        queue.currentVideo = video;
        if (!queue.player) {
            return;
        }
        queue.player.play(resource);
    }
    
    _playNextInQueue(queue: GuildQueue) {
        const nextVideo = queue.queue[0];
        queue.queue.shift();
        this._playAudio(queue, nextVideo);
    }

    _getOrCreateQueue(guildId: string): GuildQueue {
        const existingQueue = queues.get(guildId);
        if (existingQueue) {
            return existingQueue;
        }

        const newQueue: GuildQueue = {
            guildId,
            voiceChannel: undefined,
            voiceConnection: undefined,
            player: undefined,
            currentVideo: undefined,
            queue: [],
            autoplayEnabled: true,
            timeout: undefined,
        };

        queues.set(guildId, newQueue);
        return newQueue;
    }

    _fisherYatesShuffle(array: any[]) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = array[i];
            array[i] = array[j];
            array[j] = temp;
        }
        return array;
    }

    /////////////////////////////////////////
    // modified discordjs/voice example adapter
    /////////////////////////////////////////
    trackClient(client: Client) {
        if (trackedClients.has(client)) {
            return;
        }

        trackedClients.add(client);

        client.ws.on(GatewayDispatchEvents.VoiceServerUpdate, (payload: GatewayVoiceServerUpdateDispatchData) => {
            adapters.get(payload.guild_id)?.onVoiceServerUpdate(payload);
        });

        client.ws.on(GatewayDispatchEvents.VoiceStateUpdate, (payload: GatewayVoiceStateUpdateDispatchData) => {
            if (payload.guild_id && payload.session_id && payload.user_id === client.user?.id) {
                // @ts-expect-error: discord.js and @discordjs/voice resolve different copies of discord-api-types, so the payload types differ
                adapters.get(payload.guild_id)?.onVoiceStateUpdate(payload);
            }
        });

        client.on(Events.ShardDisconnect, (_, shardId) => {
            const guilds = trackedShards.get(shardId);
            if (guilds) {
                // can't use for.. in.. because es2015
                guilds.forEach((gId) => {
                    adapters.get(gId)?.destroy();
                });
            }
            trackedShards.delete(shardId);
        });
    }
    
    trackGuild(guild: Guild) {
        let guilds = trackedShards.get(guild.shardId);
        if (!guilds) {
            guilds = new Set();
            trackedShards.set(guild.shardId, guilds);
        }
        guilds.add(guild.id);
    }

    createDiscordJSAdapter(channel: VoiceBasedChannel): DiscordGatewayAdapterCreator {
        return (methods) => {
            adapters.set(channel.guild.id, methods);
            this.trackClient(channel.client);
            this.trackGuild(channel.guild);

            return {
                sendPayload(data) {
                    if (channel.guild.shard.status === Status.Ready) {
                        channel.guild.shard.send(data);
                        return true;
                    }
                    return false;
                },
                destroy() {
                    return adapters.delete(channel.guild.id);
                },
            };
        };
    }
}

export const YoutubeManager = new YoutubeManagerSingleton();
