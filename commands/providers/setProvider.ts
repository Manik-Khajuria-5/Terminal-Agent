import { Command } from 'commander';
import chalk from 'chalk';
import { loadProviders, saveProviders } from '../../state';

export const setProviderCommand = new Command("set")
    .description('Lets user set the default provider')
    .argument('<providerName>', 'Name of the provider to set as default')
    .action((providerName: string) => {
        const state = loadProviders();

        if (!state.providers[providerName]) {
            console.log(chalk.red(`Provider '${providerName}' is not configured. Login first.`));
            return;
        }

        state.default = providerName;
        saveProviders(state);
        console.log(chalk.green(`Default provider set to ${providerName}`));
    });
