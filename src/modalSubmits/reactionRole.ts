import db from "../dbManager";
import { Client, ModalSubmitInteraction } from "discord.js";

// 😭=["2931893129380312", "3129831290381"]

// function validate(data: string): boolean {
//     // single line case
//     if (!data.includes("\n")) {
//         const tuple = data.split("=");
//         if (tuple.length != 2) {
//             return false;
//         }
//     } else {
//         const rows = data.split("\n");
//         for (const row in rows) {
//             const tuple = row.split("=");
    
//         }
//     }

//     return true;
// }

function unpack(data: string): [string, string[]][] {
    return data.split("\n").map((row: string) => {
        const [emoji, roleIdsString] = row.split("=");
        const roleIds = roleIdsString.split(",");
        return [emoji, roleIds];
    });
}

// Reaction Role Modal on submit
export async function execute(client: Client, interaction: ModalSubmitInteraction) {
    const nameInput = interaction.fields.getTextInputValue("nameInput");
    const description = interaction.fields.getTextInputValue("descriptionInput");
    const data = interaction.fields.getTextInputValue("dataInput");

    // if (!validate(data)) {
    //     return interaction.reply({ content: "error" });
    // }
    
    const rows = unpack(data);

    const wrappedDescription = "```" + description + "```";
    const message = await interaction.reply({ content: wrappedDescription, fetchReply: true });
    
    db.addReactionRoleMessage(message.id, nameInput, description, []);

    for (const row of rows) {
        const [emoji, roleIds] = row;
        await message.react(emoji);
        // const messageReaction = await message.react(emoji);
        db.addReactionRole(message.id, emoji, roleIds);
    }

    db.save();

    // Promise.all([
    // 	message.react('🍎'),
    // 	message.react('🍊'),
    // 	message.react('🍇'),
    // ]);
}

