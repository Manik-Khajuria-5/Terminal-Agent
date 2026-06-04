import { Command } from 'commander';
import chalk from 'chalk';
import { loadProviders } from '../../state';

export const listCommand = new Command("list")
    .description('Lists all configured providers')
    .action(() => {
        const state = loadProviders();
        const providers = Object.keys(state.providers);

        if (providers.length === 0) {
            console.log(chalk.yellow("No providers configured. Use 'providers login' to add one."));
            return;
        }

        console.log(chalk.green("Configured providers:\n"));
        for (const name of providers) {
            const isDefault = name === state.default;
            const key = state.providers[name].api_key;
            const masked = key.slice(0, 4) + "****" + key.slice(-4);
            const label = isDefault ? chalk.cyan(`${name} (default)`) : name;
            console.log(`  ${label}  api_key: ${masked}`);
        }
    });
