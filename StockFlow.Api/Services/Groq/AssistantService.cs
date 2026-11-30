using System.Text.Json;
using System.Text.Json.Nodes;
using StockFlow.Api.Services.Inventory;

namespace StockFlow.Api.Services.Groq;

public class AssistantService
{
    private readonly GroqClient _groqClient;
    private readonly InventoryTools _inventoryTools;
    private readonly GroqOptions _options;

    public AssistantService(
        GroqClient groqClient,
        InventoryTools inventoryTools,
        GroqOptions options)
    {
        _groqClient = groqClient;
        _inventoryTools = inventoryTools;
        _options = options;
    }

    private static object[] GetToolDefinitions()
    {
        return new object[]
        {
            new
            {
                type = "function",
                function = new
                {
                    name = "get_inventory_overview",
                    description = "Gets general inventory statistics, including total products, total units and low-stock products.",
                    parameters = new
                    {
                        type = "object",
                        properties = new { },
                        additionalProperties = false
                    }
                }
            },
            new
            {
                type = "function",
                function = new
                {
                    name = "get_low_stock_products",
                    description = "Gets all products whose quantity is at or below their minimum stock level.",
                    parameters = new
                    {
                        type = "object",
                        properties = new { },
                        additionalProperties = false
                    }
                }
            },
            new
            {
                type = "function",
                function = new
                {
                    name = "search_products",
                    description = "Searches for products by their name or SKU.",
                    parameters = new
                    {
                        type = "object",
                        properties = new
                        {
                            searchTerm = new
                            {
                                type = "string",
                                description = "The product name or SKU to search for."
                            }
                        },
                        required = new[] { "searchTerm" },
                        additionalProperties = false
                    }
                }
            }
        };
    }

    private async Task<object> ExecuteFunctionAsync(
        string functionName,
        JsonElement args)
    {
        switch (functionName)
        {
            case "get_inventory_overview":
                return await _inventoryTools.GetInventoryOverviewAsync();

            case "get_low_stock_products":
                return await _inventoryTools.GetLowStockProductsAsync();

            case "search_products":
                if (!args.TryGetProperty("searchTerm", out var searchTermElement))
                {
                    throw new ArgumentException(
                        "Missing searchTerm parameter.");
                }

                var searchTerm = searchTermElement.GetString();

                if (string.IsNullOrWhiteSpace(searchTerm))
                {
                    throw new ArgumentException(
                        "Search term cannot be empty.");
                }

                return await _inventoryTools.SearchProductsAsync(searchTerm);

            default:
                throw new InvalidOperationException(
                    $"Function '{functionName}' is not allowed.");
        }
    }

    public async Task<string> GetAssistantResponseAsync(
        string question,
        IReadOnlyList<(string Role, string Content)>? history = null,
        CancellationToken cancellationToken = default)
    {
        var messages = new JsonArray
        {
            JsonSerializer.SerializeToNode(new
            {
                role = "system",
                content = """
                    You are StockFlow's inventory assistant.

                    Use the available functions to retrieve actual inventory data.
                    Never invent product names, quantities, prices or statistics.
                    If the user asks about inventory, use the appropriate function.

                    Use previous conversation messages to understand follow-up questions
                    and references such as "it", "those products" or "them".

                    Maintain the conversation context when answering follow-up questions.
                    Always use the available functions when current inventory data is needed.

                    Answer clearly and concisely.
                    """
            })
        };

        // Add previous conversation messages.
        if (history is not null)
        {
            foreach (var message in history)
            {
                if ((message.Role != "user" && message.Role != "assistant") ||
                    string.IsNullOrWhiteSpace(message.Content))
                {
                    continue;
                }

                messages.Add(JsonSerializer.SerializeToNode(new
                {
                    role = message.Role,
                    content = message.Content
                }));
            }
        }

        // Add the current user question.
        messages.Add(JsonSerializer.SerializeToNode(new
        {
            role = "user",
            content = question
        }));

        var toolRounds = 0;

        while (true)
        {
            var requestBody = new
            {
                model = _options.Model,
                messages,
                tools = GetToolDefinitions(),
                tool_choice = "auto",
                max_completion_tokens = _options.MaxOutputTokens
            };

            using var response = await _groqClient.CreateChatCompletionAsync(
                requestBody,
                cancellationToken);

            var root = response.RootElement;

            if (!root.TryGetProperty("choices", out var choices) ||
                choices.ValueKind != JsonValueKind.Array ||
                choices.GetArrayLength() == 0)
            {
                throw new InvalidOperationException(
                    "Groq returned an invalid response.");
            }

            var assistantMessage = choices[0].GetProperty("message");

            var toolCalls = assistantMessage.TryGetProperty(
                "tool_calls",
                out var calls)
                    && calls.ValueKind == JsonValueKind.Array
                        ? calls.EnumerateArray().ToList()
                        : new List<JsonElement>();

            if (toolCalls.Count == 0)
            {
                if (assistantMessage.TryGetProperty("content", out var content) &&
                    content.ValueKind == JsonValueKind.String)
                {
                    return content.GetString() ?? string.Empty;
                }

                return "I couldn't generate a response. Please try again.";
            }

            if (toolRounds >= _options.MaxToolRounds)
            {
                throw new InvalidOperationException(
                    "Groq exceeded the maximum number of function calling rounds.");
            }

            // Preserve the complete assistant message containing tool calls.
            messages.Add(JsonNode.Parse(assistantMessage.GetRawText()));

            foreach (var toolCall in toolCalls)
            {
                var callId = toolCall.GetProperty("id").GetString()
                    ?? throw new InvalidOperationException(
                        "Groq returned a tool call without an ID.");

                var function = toolCall.GetProperty("function");

                var functionName = function.GetProperty("name").GetString()
                    ?? throw new InvalidOperationException(
                        "Groq returned a tool call without a function name.");

                var argumentsJson = function.GetProperty("arguments").GetString()
                    ?? "{}";

                using var argumentsDocument =
                    JsonDocument.Parse(argumentsJson);

                var result = await ExecuteFunctionAsync(
                    functionName,
                    argumentsDocument.RootElement);

                messages.Add(new JsonObject
                {
                    ["role"] = "tool",
                    ["tool_call_id"] = callId,
                    ["name"] = functionName,
                    ["content"] = JsonSerializer.Serialize(result)
                });
            }

            toolRounds++;
        }
    }
}