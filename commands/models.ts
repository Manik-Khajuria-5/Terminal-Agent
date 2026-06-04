import { Command } from "commander";
import chalk from "chalk";
import { loadModels } from "../state";

export const modelsCommand = new Command("models")
  .description('Returns all the supported models')
  .option('-p, --provider <providerName>', 'Filter by provider name')
  .action((options) => {
    const models = loadModels();

    const filtered = options.provider
      ? models.filter((m) => m.provider === options.provider)
      : models;

    if (filtered.length === 0) {
      console.log(chalk.yellow("No models found."));
      return;
    }

    console.log(chalk.green("Supported models:\n"));
    for (const entry of filtered) {
      console.log(chalk.cyan(`  ${entry.provider}:`));
      for (const model of entry.models) {
        console.log(`    - ${model}`);
      }
    }

    console.log(chalk.gray(`\n  Config: ~/.local/state/opencode/model.json`));
  });
