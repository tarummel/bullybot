import { writeFile } from 'fs';

const DB_PATH = "./db.json";
const REACTION_ROLE_MESSAGES = "reactionRolesMessages";
const REACTION_ROLE = "reactionRole";

type Database = {
    [reactionRoleMessages: string]: ReactionRoleMessage | {};
}

type ReactionRoleMessage = {
    id: string;
    name: string;
    messageId: string;
    description: string;
    reactionRoles: ReactionRole[];
};

type ReactionRole = {
    emoji: string;
    roleIds: string[];
};

class dbManager {
    hasLoaded: boolean;
    dirty: boolean;
    db: Database;

    constructor() {
        this.hasLoaded = false;
        this.dirty = false;
        this.db = require("../db.json");

        // reaction roles are keyed by messageID under REACTION_ROLE_MESSAGES
        if (!this.db[REACTION_ROLE_MESSAGES]) {
            console.log("Adding db bucket:", REACTION_ROLE_MESSAGES);
            this.db[REACTION_ROLE_MESSAGES] = {};
        }
    }

    newId(this: any): string {
        return Math.floor(Math.random() * Date.now()).toString(16);
    }

    save(this: any, path: string = DB_PATH) {
        if (!this.dirty) {
            console.log("No database save required.")
            return false;
        }

        console.log(`Writing database to file ${path}`);
        writeFile("./db.json", JSON.stringify(this.db, null, 2), function(error) {
            if (error) {
                console.error("Failed to save database");
            }
        });
        console.log("Done saving.");
        return true;
    }

    getAllReactionRoleMessages(this: any) {
        return this.db[REACTION_ROLE_MESSAGES];
    }

    getReactionRoleMessage(this: any, messageId: string) {
        return this.db[REACTION_ROLE_MESSAGES][messageId];
    }

    // getReactionRole(this: any, messageId: string) {
    //     for (const reactionRole of this.db[REACTION_ROLE_MESSAGES][messageId].reactionRoles) {
    //         if ()
    //     }
    //     return [reactionId];
    // }
    
    addReactionRoleMessage(this: any, messageId: string, name: string, description: string, reactionRoles: ReactionRole[]) {
        const newReactionRoleMessage: ReactionRoleMessage = {
            id: this.newId(),
            messageId: messageId,
            name: name,
            description: description,
            reactionRoles: reactionRoles,
        }

        this.db[REACTION_ROLE_MESSAGES][messageId] = newReactionRoleMessage;
        this.dirty = true;
        return newReactionRoleMessage;
    }

    addReactionRole(this: any, messageId: string, emoji: string, roleIds: string[]) {
        const newReactionRole: ReactionRole = {
            emoji: emoji,
            roleIds: roleIds,
        };
        const copy = this.db[REACTION_ROLE_MESSAGES][messageId].reactionRoles
        copy.push(newReactionRole);
        this.db[REACTION_ROLE_MESSAGES][messageId].reactionRoles = copy;
        this.dirty = true;
        return newReactionRole;
    }

    deleteReactionRoleMessage(this: any, messageId: string) {
        delete this.db[REACTION_ROLE_MESSAGES][messageId];
        this.dirty = true;
        return true;
    }

    // deleteReactionRole(this: any, messageId: string): boolean {
    //     delete this.db[REACTION_ROLE_MESSAGES][messageId].reactionRoleIds = {};
    //     return true;
    // }
}

const db = new dbManager();
export default db;
