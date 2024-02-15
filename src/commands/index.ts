import * as create_reaction_role from "./createReactionRole";
import * as roll from "./roll";
import * as coinflip from "./coinflip";
import * as birthday_add from "./birthdayAdd";
import * as birthday_remove from "./birthdayRemove";
import * as birthday_role_create from "./birthdayRoleCreate";
import * as birthday_role_delete from "./birthdayRoleDelete";
import * as magic_8_ball from "./magic8Ball";
import * as help from "./help";
import * as ping from "./ping";
import * as poll_create from "./pollCreate";

// the order here controls the order of commands listed with /help
// exported name must match the /command_name
export const commands = {
    help,
    ping,
    coinflip,
    roll,
    magic_8_ball,
    birthday_add,
    birthday_remove,
    birthday_role_create,
    birthday_role_delete,
    create_reaction_role,
    poll_create,
};