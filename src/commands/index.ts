import * as help from "./help";
import * as ping from "./ping";
import * as coinflip from "./coinflip";
import * as roll from "./roll";
import * as magic_8_ball from "./magic8Ball";
import * as poll from "./poll";

import * as birthday_add from "./birthdayAdd";
import * as birthday_remove from "./birthdayRemove";
import * as birthday_role_create from "./birthdayRoleCreate";
import * as birthday_role_delete from "./birthdayRoleDelete";

// import * as create_reaction_role from "./createReactionRole";

import * as youtube_join from "./youtubeJoin";
import * as youtube_disconnect from "./youtubeDisconnect";
import * as youtube_play from "./youtubePlay";
import * as youtube_add from "./youtubeAdd";
import * as youtube_remove from "./youtubeRemove";
import * as youtube_clear from "./youtubeClear";
import * as youtube_queue from "./youtubeQueue";
import * as youtube_skip from "./youtubeSkip";
import * as youtube_stop from "./youtubeStop";

// the order here controls the order of commands listed with /help
// exported name must match the /command_name
export const commands = {
    help,
    ping,
    coinflip,
    roll,
    magic_8_ball,
    poll,
    birthday_add,
    birthday_remove,
    birthday_role_create,
    birthday_role_delete,
    // create_reaction_role,
    youtube_join,
    youtube_disconnect,
    youtube_play,
    youtube_add,
    youtube_remove,
    youtube_clear,
    youtube_queue,
    youtube_skip,
    youtube_stop,
};