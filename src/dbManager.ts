import { writeFile } from "fs";
import { config } from "./config";

type Database = {
    reactionRoleMessages: ReactionRoleMessages;
    createdRoles: CreatedRoles;
    birthdays: Birthdays;
}

type ReactionRoleMessages = {
    [reactionRoleMessages: string]: ReactionRoleMessage
}

type ReactionRoleMessage = {
    id: string;
    name: string;
    messageId: string;
    description: string;
    reactionRoles: ReactionRole[];
};

// reaction roles are keyed by messageID under REACTION_ROLE_MESSAGES
type ReactionRole = {
    emoji: string;
    roleIds: string[];
};

export enum CreatedRoleTypes {
    Birthday = 1,
}

type CreatedRole = {
    id: string;
    type: CreatedRoleTypes;
    guildId: string;
};

type CreatedRoles = {
    [roleId: string]: CreatedRole;
}

type Birthdays = {
    [memberId: string]: Birthday;
}

type Birthday = {
    id: string;
    // guildId: string;
    memberId: string;
    date: number;
    firstName: string;
};

class dbManager {
    hasLoaded: boolean;
    dirty: boolean;
    path: string;
    db: Database;

    constructor() {
        this.hasLoaded = false;
        this.dirty = false;
        this.path = config.DB_PATH;
        this.db = require(config.DB_PATH);

        // Init buckets
        // for (const name of [REACTION_ROLE_MESSAGES, CREATED_ROLES, BIRTHDAYS]) {
        //     if (!this.db[name]) {
        //         console.log("Adding db bucket:", name);
        //         this.db[name] = {};
        //     }
        // }
    }

    newId(this: any): string {
        return Math.floor(Math.random() * Date.now()).toString(16);
    }

    save(this: any): boolean {
        if (!this.dirty) {
            console.log("No database save required.");
            return false;
        }

        console.log(`Writing database to file ${this.path}`);
        writeFile("./db.json", JSON.stringify(this.db, null, 2), function(error) {
            if (error) {
                console.error("Failed to save database");
            }
        });
        console.log("Done saving.");
        return true;
    }

    getAllReactionRoleMessages(this: any): ReactionRoleMessages {
        return this.db.reactionRoleMessages;
    }

    getReactionRoleMessage(this: any, messageId: string): ReactionRoleMessage {
        return this.db.reactionRoleMessages[messageId];
    }

    getBirthdays(this: any): Birthdays {
        return this.db.birthdays;
    }

    // getBirthday(this: any, guildId: string, memberId: string): Birthday {
    //     const bdays = this.getAllBirthdays();
    //     for (let i = 0; i < bdays.length; i++) {
    //         if (bdays[i].type === CreatedRoleTypes.Birthday && bdays[i].guildId === guildId) {

    //         }
    //     }
    //     return null;
    // }

    getCreatedRoles(this: any): CreatedRoles {
        return this.db.createdRoles;
    }

    getCreatedRolesByType(this: any, filterType: CreatedRoleTypes): CreatedRole[] {
        const roles = this.getCreatedRoles();
        const filtered = [];
    
        for (const id in roles) {
            const r: CreatedRole = roles[id];
            if (r.type === filterType) {
                filtered.push(r);
            }
        }
        return filtered;
    }
    
    // getReactionRole(this: any, messageId: string) {
    //     for (const reactionRole of this.db[REACTION_ROLE_MESSAGES][messageId].reactionRoles) {
    //         if ()
    //     }
    //     return [reactionId];
    // }
    
    addReactionRoleMessage(this: any, messageId: string, name: string, description: string, reactionRoles: ReactionRole[]): ReactionRoleMessage {
        const newReactionRoleMessage: ReactionRoleMessage = {
            id: this.newId(),
            messageId: messageId,
            name: name,
            description: description,
            reactionRoles: reactionRoles,
        };

        if (!this.db.reactionRoleMessages) {
            this.db.reactionRoleMessages = {};
        }

        this.db.reactionRoleMessages[messageId] = newReactionRoleMessage;
        this.dirty = true;
        return newReactionRoleMessage;
    }

    addReactionRole(this: any, messageId: string, emoji: string, roleIds: string[]): ReactionRole {
        const newReactionRole: ReactionRole = {
            emoji: emoji,
            roleIds: roleIds,
        };
        const copy = this.db.reactionRoleMessages[messageId].reactionRoles;
        copy.push(newReactionRole);
        this.db.reactionRoleMessages[messageId].reactionRoles = copy;
        this.dirty = true;
        return newReactionRole;
    }
    
    addCreatedRole(this: any, type: CreatedRoleTypes, guildId: string, roleId: string): CreatedRole {
        const newCreatedRole: CreatedRole = {
            id: roleId,
            type: type,
            guildId: guildId, 
        };

        if (!this.db.createdRoles) {
            this.db.createdRoles = {};
        }

        this.db.createdRoles[roleId] = newCreatedRole;
        this.dirty = true;
        return newCreatedRole;
    }

    addBirthday(this: any, guildId: string, memberId: string, date: number, firstName: string): Birthday {
        const newBirthday: Birthday = {
            id: this.newId(),
            // guildId: guildId,
            memberId: memberId,
            date: date,
            firstName: firstName,
        };

        if (!this.db.birthdays) {
            this.db.birthdays = {};
        }

        console.log("db", this.db.toString())
        this.db.birthdays[memberId] = newBirthday;
        this.dirty = true;
        return newBirthday;
    }

    deleteReactionRoleMessage(this: any, messageId: string): boolean {
        if (!this.db.reactionRoleMessages || !this.db.reactionRoleMessages[messageId]) {
            console.log("Skipping delete for", messageId)
            return false;
        }

        delete this.db.reactionRoleMessages[messageId];
        this.dirty = true;
        return true;
    }

    // deleteReactionRole(this: any, messageId: string): boolean {
    //     delete this.db[REACTION_ROLE_MESSAGES][messageId].reactionRoleIds = {};
    //     return true;
    // }

    // deleteCreatedRole(this: any, type: CreatedRoleTypes, guildId: string) {

    // }

    deleteBirthday(this: any, birthdayId: string): boolean {
        if (!this.db.birthdays || !this.db.birthdays[birthdayId]) {
            console.log("Skipping delete for", birthdayId)
            return false;
        }
        
        delete this.db.birthdays[birthdayId];
        this.dirty = true;
        return true;
    }
}

const db = new dbManager();
export default db;
