import * as help from "./help";
import * as ping from "./ping";
import * as coinflip from "./coinflip";
import * as roll from "./roll";
import * as magic_8_ball from "./magic8Ball";
import * as poll from "./poll";
import * as restart from "./restart";

import * as birthday_add from "./birthdayAdd";
import * as birthday_delete from "./birthdayDelete";
import * as birthday_role_create from "./birthdayRoleCreate";
import * as birthday_role_delete from "./birthdayRoleDelete";

import * as yt_add from "./youtubeAdd";
import * as yt_autoplay from "./youtubeAutoPlay";
import * as yt_clear from "./youtubeClear";
import * as yt_current from "./youtubeCurrent";
import * as yt_disconnect from "./youtubeDisconnect";
import * as yt_join from "./youtubeJoin";
import * as yt_pause from "./youtubePause";
import * as yt_play from "./youtubePlay";
import * as yt_queue from "./youtubeQueue";
import * as yt_remove from "./youtubeRemove";
import * as yt_shuffle from "./youtubeShuffle";
import * as yt_skip from "./youtubeSkip";
import * as yt_start from "./youtubeStart";
import * as yt_stop from "./youtubeStop";

import * as rr_build from "./rrBuild";
import * as rr_add from "./rrAdd";
import * as rr_remove from "./rrRemove";
import * as rr_title from "./rrTitle";
import * as rr_description from "./rrDescription";
import * as rr_color from "./rrColor";
import * as rr_destroy from "./rrDestroy";

// the order here controls the order of commands listed with /help
// exported name must match the /command_name
export const commands = {
    help,
    ping,
    coinflip,
    roll,
    magic_8_ball,
    poll,
    restart,
    birthday_add,
    birthday_delete,
    birthday_role_create,
    birthday_role_delete,
    yt_join,
    yt_disconnect,
    yt_current,
    yt_play,
    yt_stop,
    yt_queue,
    yt_start,
    yt_pause,
    yt_add,
    yt_remove,
    yt_skip,
    yt_clear,
    yt_shuffle,
    yt_autoplay,
    rr_build,
    rr_destroy,
    rr_add,
    rr_remove,
    rr_title,
    rr_description,
    rr_color,
};