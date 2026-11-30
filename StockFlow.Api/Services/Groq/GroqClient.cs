using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;

namespace StockFlow.Api.Services.Groq;

public class GroqClient
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly GroqOptions _options;

    public GroqClient(
        HttpClient httpClient,
        IConfiguration configuration,
        GroqOptions options)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _options = options;

        _httpClient.Timeout = TimeSpan.FromSeconds(60);
    }

    public async Task<JsonDocument> CreateChatCompletionAsync(
        object requestBody,
        CancellationToken cancellationToken = default)
    {
        var apiKey = _configuration["GROQ_API_KEY"];

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException(
                "Groq API key is not configured. Set the GROQ_API_KEY environment variable.");
        }

        var url = "https://api.groq.com/openai/v1/chat/completions";

        var json = JsonSerializer.Serialize(requestBody);

        using var request = new HttpRequestMessage(HttpMethod.Post, url);

        request.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", apiKey);

        request.Content = new StringContent(
            json,
            Encoding.UTF8,
            "application/json");

        try
        {
            using var response = await _httpClient.SendAsync(
                request,
                cancellationToken);

            var responseBody = await response.Content.ReadAsStringAsync(
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                throw new HttpRequestException(
                    $"Groq API error ({(int)response.StatusCode}): {responseBody}",
                    null,
                    response.StatusCode);
            }

            return JsonDocument.Parse(responseBody);
        }
        catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            throw new TimeoutException(
                "Groq API did not respond within 60 seconds.");
        }
    }
}
