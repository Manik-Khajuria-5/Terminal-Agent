import { Command } from 'commander';
import chalk from 'chalk';
import { loadProviders, saveProviders } from '../../state';

export const loginCommand = new Command("login")
    .description('Lets user login into the provider (use it as default)')
    .requiredOption('-p, --provider <providerName>', 'Name of the provider (gemini, claude, openai)')
    .requiredOption('-a, --api_key <apiKey>', 'Your api key')
    .action((options) => {
        const state = loadProviders();
        state.providers[options.provider] = { api_key: options.api_key };

        if (!state.default) {
            state.default = options.provider;
        }

        saveProviders(state);
        console.log(chalk.green(`Logged in to ${options.provider} successfully!`));
    });
