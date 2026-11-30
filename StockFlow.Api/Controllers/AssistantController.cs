using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Api.Services.Groq;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AssistantController : ControllerBase
{
    private readonly AssistantService _assistantService;

    public AssistantController(AssistantService assistantService)
    {
        _assistantService = assistantService;
    }

    public record ChatMessageRequest(string Role, string Content);

    public record AskRequest(
        string Question,
        List<ChatMessageRequest>? History = null);

    public record AskResponse(string Answer);

    [HttpPost("ask")]
    public async Task<ActionResult<AskResponse>> Ask(
        [FromBody] AskRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Question))
            return BadRequest("Question cannot be empty.");

        if (request.Question.Length > 2000)
            return BadRequest("Question cannot exceed 2000 characters.");

        var history = request.History ?? new List<ChatMessageRequest>();

        if (history.Count > 20)
            return BadRequest("Conversation history cannot exceed 20 messages.");

        if (history.Any(m =>
            m is null ||
            (m.Role != "user" && m.Role != "assistant") ||
            string.IsNullOrWhiteSpace(m.Content) ||
            m.Content.Length > 8000))
        {
            return BadRequest("Invalid conversation history.");
        }

        var conversationHistory = history
            .Select(m => (m.Role, m.Content))
            .ToList();

        var answer = await _assistantService.GetAssistantResponseAsync(
            request.Question,
            conversationHistory,
            cancellationToken);

        return Ok(new AskResponse(answer));
    }
}