import SimpleCommand from "../../../struct/commands/SimpleCommand";
import CommandCategory from "../../../struct/commands/CommandCategory";
import MessageCommandContext from "../../../struct/MessageCommandContext";

export default {
	name: "support",
	aliases: ["donate", "tip"],
	description: "Where to get help with Gangio AutoMod.",
	documentation: "/miscellaneous/support",
	guildOnly: false,
	category: CommandCategory.Miscellaneous,
	run: async (message: MessageCommandContext) => {
		message.reply({
			content: `Need help with AutoMod? Ask in the Gangio Official Server or open the dashboard: <${process.env["WEB_UI_URL"]}>`,
		});
	},
} as SimpleCommand;
