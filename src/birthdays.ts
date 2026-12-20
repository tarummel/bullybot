import { ChannelType, Client, TextChannel } from "discord.js";
import getErrorMessage from "./helpers";
import cron from "node-cron";
import db, { Birthday, CreatedRoleTypes } from "./dbManager";

function isBirthdayToday(b: Birthday, nowUtc: Date): boolean {
    const bdate = new Date(b.date);
    const tzOffset = b.utcTimezoneOffset ?? -5; // fallback east coast

    // shift "now" by the user's offset, then read it with UTC getters only
    const userNow = new Date(nowUtc.getTime() + tzOffset * 60 * 60 * 1000);

    return bdate.getUTCMonth() === userNow.getUTCMonth() &&
           bdate.getUTCDate() === userNow.getUTCDate();
}

// seperate out birthday logic from cronjob for testing 
async function doBirthdayCheck(client: Client) {
    console.log("Running scheduled birthday cronjob...");
    const utcNow = new Date();

    // TODO: change this when each bot runs more than one server
    const guild = client.guilds.cache.first();
    if (!guild) {
        console.error("No guild available for birthday cronjob");
        return;
    }

    // admin-defined system channel OR fallback to the first text channel we can find
    const channel = guild.systemChannel ??
        guild.channels.cache.find((c): c is TextChannel => c.type === ChannelType.GuildText);
    if (!channel) {
        console.error("No channel found to send birthday message!", "guild", guild.id);
        return;
    }

    const birthdayRole = db.getCreatedRolesByType(CreatedRoleTypes.Birthday)[0];
    if (!birthdayRole) {
        console.error("No birthday role has been created");
        return;
    }

    for (const b of Object.values(db.getBirthdays())) {
        try {
            const member = await guild.members.fetch(b.memberId).catch(() => null);
            if (!member) {
                console.error("Couldn't get birthday member", "guild", guild.id, "memberId", b.memberId);
                continue;
            }

            const isBirthday = isBirthdayToday(b, utcNow);
            const hasRole = member.roles.cache.has(birthdayRole.id);

            // clear out old birthday havers
            if (hasRole && !isBirthday) {
                console.log("Removing outdated birthday for ", member.user.globalName);
                await member.roles.remove(birthdayRole.id);
                continue;
            }

            // celebrate!
            if (isBirthday && !hasRole) {
                console.log(`Happy birthday to ${member.id}`);
                // role first, so a failed add can't cause repeat announcements
                await member.roles.add(birthdayRole.id);
                await channel.send(`🎉 It's ${member.user.globalName}'s birthday @everyone !!! 🎉`);
                // await channel.send(`Here's your present 🎁 https://itsyourbirthday.today/?name=${b.firstName} 🎁`);
            }
        } catch (error: unknown) {
            console.error(getErrorMessage(error));
        }
    }
}

function startBirthdayCronjob(client: Client) {
    console.log("Enabling birthday cronjob");
    cron.schedule("0 * * * *", async () => {
        await doBirthdayCheck(client);
    });
}
