import { Command } from 'commander';
import chalk from 'chalk';
import { loadProviders, saveProviders } from '../../state';

export const setProviderCommand = new Command("set")
    .description('Lets user set the default provider')
    .argument('<providerName>', 'Name of the provider to set as default')
    .action((providerName: string) => {
        const state = loadProviders();
        const provider = providerName.split('/')[0];

        if (!state.providers[provider]) {
            console.log(chalk.red(`Provider '${provider}' is not configured. Login first.`));
            return;
        }

        state.default = providerName;
        saveProviders(state);
        console.log(chalk.green(`Default provider set to ${providerName}`));
    });
