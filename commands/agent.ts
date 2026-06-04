import { Command } from "commander";
import chalk from "chalk";
import readline from "readline";
import { loadProviders, loadModels } from "../state";

interface Message {
  role: "user" | "assistant" | "model";
  content: string;
}

async function callGemini(apiKey: string, model: string, history: Message[]): Promise<string> {
  const contents = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || JSON.stringify(data));
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
}

async function callOpenAI(apiKey: string, model: string, history: Message[]): Promise<string> {
  const messages = history.map((m) => ({ role: m.role, content: m.content }));
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || JSON.stringify(data));
  return data.choices?.[0]?.message?.content || "No response";
}

async function callClaude(apiKey: string, model: string, history: Message[]): Promise<string> {
  const messages = history.map((m) => ({ role: m.role, content: m.content }));
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model, max_tokens: 1024, messages }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || JSON.stringify(data));
  return data.content?.[0]?.text || "No response";
}

async function callProvider(providerName: string, apiKey: string, model: string, history: Message[]): Promise<string> {
  if (providerName === "gemini") return callGemini(apiKey, model, history);
  if (providerName === "openai") return callOpenAI(apiKey, model, history);
  if (providerName === "claude") return callClaude(apiKey, model, history);
  throw new Error(`Unsupported provider: ${providerName}`);
}

function prompt(rl: readline.Interface, query: string): Promise<string> {
  return new Promise((resolve) => rl.question(query, resolve));
}

export const agentCommand = new Command("agent")
  .description('Runs the agent in interactive chat mode')
  .option('-p, --prompt <prompt>', 'Send a single prompt instead of chat mode')
  .option('-m, --model <modelName>', 'Model to use (e.g. gemini-2.5-pro, gpt-4o)')
  .action(async (options) => {
    const state = loadProviders();

    if (!state.default) {
      console.log(chalk.red("No default provider set. Use 'providers login' and 'providers set' first."));
      return;
    }

    const providerName = state.default.split('/')[0];
    const defaultModel = state.default.includes('/') ? state.default.split('/').slice(1).join('/') : null;

    if (!state.providers[providerName]) {
      console.log(chalk.red(`Provider '${providerName}' is not configured. Login first.`));
      return;
    }

    const apiKey = state.providers[providerName].api_key;
    const models = loadModels();
    const modelEntry = models.find((m) => m.provider === providerName);

    if (!modelEntry || modelEntry.models.length === 0) {
      console.log(chalk.red(`No models found for provider '${providerName}'.`));
      return;
    }

    let model: string;
    if (options.model) {
      if (!modelEntry.models.includes(options.model)) {
        console.log(chalk.red(`Model '${options.model}' not found for ${providerName}.`));
        console.log(chalk.yellow(`Available: ${modelEntry.models.join(", ")}`));
        return;
      }
      model = options.model;
    } else if (defaultModel) {
      model = defaultModel;
    } else {
      model = modelEntry.models[0];
    }

    const history: Message[] = [];

    // Single prompt mode (non-interactive)
    if (options.prompt) {
      console.log(chalk.cyan(`Using provider: ${providerName}, model: ${model}\n`));
      history.push({ role: "user", content: options.prompt });
      try {
        const response = await callProvider(providerName, apiKey, model, history);
        console.log(chalk.green("Response:\n"));
        console.log(response);
      } catch (err: any) {
        console.log(chalk.red(`Error: ${err.message}`));
      }
      return;
    }

    // Interactive chat loop
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

    console.log(chalk.cyan(`\n  opencode agent — ${providerName} (${model})`));
    console.log(chalk.gray(`  Type your message. Type "exit" or "quit" to stop.\n`));

    while (true) {
      const userInput = await prompt(rl, chalk.green("You > "));

      if (!userInput.trim()) continue;
      if (["exit", "quit"].includes(userInput.trim().toLowerCase())) {
        console.log(chalk.gray("Goodbye!"));
        rl.close();
        break;
      }

      history.push({ role: "user", content: userInput });

      try {
        process.stdout.write(chalk.gray("Thinking...\r"));
        const response = await callProvider(providerName, apiKey, model, history);
        process.stdout.write("             \r");
        history.push({ role: "assistant", content: response });
        console.log(chalk.cyan("AI >"), response, "\n");
      } catch (err: any) {
        console.log(chalk.red(`Error: ${err.message}\n`));
        history.pop(); // remove failed user message
      }
    }
  });
