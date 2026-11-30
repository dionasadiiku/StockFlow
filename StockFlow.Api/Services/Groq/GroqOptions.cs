namespace StockFlow.Api.Services.Groq;

public class GroqOptions
{
    public const string SectionName = "Groq";

    public string Model { get; set; } = "openai/gpt-oss-20b";

    public int MaxOutputTokens { get; set; } = 1024;

    public int MaxToolRounds { get; set; } = 5;
}
