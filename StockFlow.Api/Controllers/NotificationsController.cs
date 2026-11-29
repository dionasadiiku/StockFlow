using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Api.Dtos;
using StockFlow.Api.Services;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class NotificationsController : ControllerBase
{
    private readonly LowStockJob _job;
    private readonly ILogger<NotificationsController> _logger;

    public NotificationsController(LowStockJob job, ILogger<NotificationsController> logger)
    {
        _job = job;
        _logger = logger;
    }

    // POST /api/notifications/low-stock/run
    [HttpPost("low-stock/run")]
    public async Task<ActionResult<LowStockRunDto>> RunLowStockCheck(CancellationToken ct)
    {
        if (!_job.Enabled)
            return BadRequest("Email alerts are disabled. Set Email:Enabled to true.");

        try
        {
            var reported = await _job.RunAsync(ct);
            return new LowStockRunDto(reported);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "Could not send the low-stock email.");
            return StatusCode(502, "Could not send the email. Is the mail server running?");
        }
    }
}