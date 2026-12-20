import * as help from "./help";
import * as ping from "./ping";
import * as coinflip from "./coinflip";
import * as roll from "./roll";
import * as magic_8_ball from "./magic8Ball";
import * as poll from "./poll";
import * as restart from "./restart";
import * as holiday_time from "./holidayTime";

import * as birthdays from "./birthdays";
import * as birthday_add from "./birthdayAdd";
import * as birthday_delete from "./birthdayDelete";
import * as birthday_role_create from "./birthdayRoleCreate";
import * as birthday_role_delete from "./birthdayRoleDelete";

// import * as join from "./join";
// import * as disconnect from "./disconnect";

// import * as yt_add from "./ytAdd";
// import * as yt_autoplay from "./ytAutoPlay";
// import * as yt_clear from "./ytClear";
// import * as yt_current from "./ytCurrent";
// import * as yt_pause from "./ytPause";
// import * as yt_play from "./ytPlay";
// import * as yt_queue from "./ytQueue";
// import * as yt_remove from "./ytRemove";
// import * as yt_shuffle from "./ytShuffle";
// import * as yt_skip from "./ytSkip";
// import * as yt_start from "./ytStart";
// import * as yt_stop from "./ytStop";
// import * as yt_search from "./ytSearch";

import * as rr_build from "./rrBuild";
import * as rr_add from "./rrAdd";
import * as rr_remove from "./rrRemove";
import * as rr_title from "./rrTitle";
import * as rr_description from "./rrDescription";
import * as rr_color from "./rrColor";
import * as rr_destroy from "./rrDestroy";

import * as w2g from "./w2g";
import * as presence from "./presence";
import * as steal from "./steal";
import * as steal_other from "./stealOther";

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
    holiday_time,
    birthdays,
    birthday_add,
    birthday_delete,
    birthday_role_create,
    birthday_role_delete,
    // join,
    // disconnect,
    // yt_current,
    // yt_play,
    // yt_stop,
    // yt_queue,
    // yt_start,
    // yt_pause,
    // yt_add,
    // yt_remove,
    // yt_skip,
    // yt_clear,
    // yt_shuffle,
    // yt_search,
    // yt_autoplay,
    rr_build,
    rr_destroy,
    rr_add,
    rr_remove,
    rr_title,
    rr_description,
    rr_color,
    w2g,
    presence,
    steal,
    steal_other,
};