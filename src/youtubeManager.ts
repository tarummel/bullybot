import { ChannelType, Client, Events, GatewayDispatchEvents, GatewayVoiceServerUpdateDispatchData, GatewayVoiceStateUpdateDispatchData, Guild, Snowflake, Status, TextChannel, VoiceBasedChannel, VoiceChannel } from "discord.js";
import { joinVoiceChannel, DiscordGatewayAdapterLibraryMethods, DiscordGatewayAdapterCreator, entersState, VoiceConnectionStatus, VoiceConnection, StreamType, createAudioResource, createAudioPlayer, AudioPlayerStatus, AudioPlayer } from "@discordjs/voice";
import ytdl from "ytdl-core";
import { getErrorMessage } from "./helpers";

const MAX_QUEUED_VIDEOS = 20;

type Video = {
    url: string,
    videoId: string,
    title: string,
}

type GuildQueue = {
    guildId: string,
    voiceChannel: VoiceChannel | undefined,
    voiceConnection: VoiceConnection | undefined,
    player: AudioPlayer | undefined,
    currentVideo: Video | undefined,
    queue: Video[],
    volume: number,
    autoplayEnabled: boolean,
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
        const connection = await this._connect(channel);
        const queue = this._getOrCreateQueue(guildId);
        queue.voiceConnection = connection;
        queue.voiceChannel = channel;
    }

    disconnect(guildId: string) {
        const queue = queues.get(guildId);
        if (queue && queue.voiceConnection) {
            queue.voiceConnection.destroy();
        }
    }

    async play(guild: Guild, voiceChannel: VoiceChannel, url: string) {
        const guildId = guild.id;
        const queue = this._getOrCreateQueue(guildId);

        if (!queue.voiceConnection) {
            queue.voiceConnection = await this._connect(voiceChannel);
            if(!queue.voiceConnection) {
                return;
            }
        }

        queue.voiceChannel = voiceChannel;

        const video = await this._getYoutubeVideoInfo(url);
        if (!video) {
            return;
        }
        this._playAudio(queue, video);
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

    async addToQueue(guild: Guild, url: string) {
        const queue = this._getOrCreateQueue(guild.id);
        const video = await this._getYoutubeVideoInfo(url);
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
            console.log("Connection ready state error:", getErrorMessage(error));
        }
    }

    async _getYoutubeVideoInfo(url: string) {
        try {
            const videoInfo = await ytdl.getBasicInfo(url);
            const video: Video = {
                url,
                videoId: videoInfo.videoDetails.videoId,
                title: videoInfo.videoDetails.title,
            };
            return video;
        } catch (error: any) {
            console.log(getErrorMessage(error));
            return;
        }        
    }

    async _playAudio(queue: GuildQueue, video: Video) {
        if (!queue.voiceConnection) {
            return;
        }

        if (!queue.player) {
            queue.player = createAudioPlayer();

            queue.player.on(AudioPlayerStatus.Idle, () => {
                queue.currentVideo = undefined;

                if (queue.autoplayEnabled && queue.queue.length) {
                    this._playNextInQueue(queue);
                }
            });

            // queue.player.on(AudioPlayerStatus.Playing, () => {});
            // queue.player.on(AudioPlayerStatus.Paused, () => {});

            queue.player.on("error", (e: any) => {
                console.log("AudioPlayer error raw:", e);
                console.log("AudioPlayer error:", getErrorMessage(e));
            });

            queue.voiceConnection.subscribe(queue.player);
        }        

        const resource = await this._getPlayableResource(video.url);
        queue.currentVideo = video;
        queue.player.play(resource);
    }

    async _getPlayableResource(url: string) {
        const stream = ytdl(url, {
            quality: "highestaudio",
            filter: "audioonly",
            dlChunkSize: 1024 * 1024,
        });
        const resource = createAudioResource(stream, {
            inputType: StreamType.WebmOpus,
            // inlineVolume: true,
        });

        return resource;
    }
    
    _playNextInQueue(queue: GuildQueue) {
        const nextVideo = queue.queue[0];
        queue.queue.shift();
        this._playAudio(queue, nextVideo);
    }

    _getOrCreateQueue(guildId: string): GuildQueue {
        if (queues.has(guildId)) {
            // @ts-ignore
            return queues.get(guildId);
        }

        const newQueue: GuildQueue = {
            guildId,
            voiceChannel: undefined,
            voiceConnection: undefined,
            player: undefined,
            volume: 50,
            currentVideo: undefined,
            queue: [],
            autoplayEnabled: true,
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
                adapters.get(payload.guild_id)?.onVoiceStateUpdate(payload);
            }
        });

        client.on(Events.ShardDisconnect, (_, shardId) => {
            const guilds = trackedShards.get(shardId);
            if (guilds) {
                // can't use for.. in.. because es2015
                guilds.forEach((gId) => {
                    adapters.get(gId)?.destroy();
                })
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
