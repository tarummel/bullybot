import { REST, Routes } from "discord.js";
import { config } from "./config";
import { commands } from "./commands";

const slashCommands = Object.values(commands).map((command) => command.data);

const rest = new REST({ version: "10" }).setToken(config.DISCORD_TOKEN);

type DeployCommandsProps = {
    guildId: string;
};

export async function deployCommands({ guildId }: DeployCommandsProps) {
    try {        
        await rest.put(
            Routes.applicationGuildCommands(config.APPLICATION_ID, guildId), { body: slashCommands }
        );
    } catch (error: unknown) {
        console.error(error);
    }
}
