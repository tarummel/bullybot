import * as create_reaction_role from "./createReactionRole";
import * as roll from "./roll";
import * as coinflip from "./coinflip";
import * as add_birthday from "./addBirthday";
import * as delete_birthday from "./deleteBirthday";
import * as create_birthday_role from "./createBirthdayRole";
import * as magic_8_ball from "./magic8Ball";
import * as help from "./help";
import * as ping from "./ping";

// the order here controls the order of commands listed with /help
// exported name must match the /command_name
export const commands = {
    help,
    ping,
    coinflip,
    roll,
    magic_8_ball,
    add_birthday,
    delete_birthday,
    create_birthday_role,
    create_reaction_role,
};