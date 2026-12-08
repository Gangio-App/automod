import SimpleCommand from "../../../struct/commands/SimpleCommand";
import CommandCategory from "../../../struct/commands/CommandCategory";
import MessageCommandContext from "../../../struct/MessageCommandContext";

export default {
	name: "test",
	aliases: [],
	description: "Checks that the bot works.",
	documentation: "/miscellaneous/test",
	guildOnly: false,
	category: CommandCategory.Miscellaneous,
	run: async (message: MessageCommandContext) => {
		message.reply({
			content: "Beep boop.",
			embeds: [
				{
					colour: "#9ee09c",
					title: "Test Success!",
					description: "You've successfully tested the bot. It works.",
					url: process.env["WEB_UI_URL"] || "https://gangio.chromemt2.fun/automod",
					icon_url: "https://gangio.chromemt2.fun/favicon.svg",
				},
			],
		});
	},
} as SimpleCommand;
