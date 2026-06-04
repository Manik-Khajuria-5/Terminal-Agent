import { Command } from 'commander';
import chalk from 'chalk';
import { loadProviders, saveProviders } from '../../state';

export const logoutCommand = new Command("logout")
    .description('Lets user logout from the provider')
    .requiredOption('-p, --provider <providerName>', 'Name of the provider (gemini, claude, openai)')
    .action((options) => {
        const state = loadProviders();

        if (!state.providers[options.provider]) {
            console.log(chalk.red(`Provider '${options.provider}' is not configured.`));
            return;
        }

        delete state.providers[options.provider];

        if (state.default === options.provider) {
            const remaining = Object.keys(state.providers);
            state.default = remaining.length > 0 ? remaining[0] : "";
        }

        saveProviders(state);
        console.log(chalk.green(`Logged out from ${options.provider} successfully!`));
    });
