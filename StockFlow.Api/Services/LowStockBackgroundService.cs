using Microsoft.Extensions.Options;

namespace StockFlow.Api.Services;

// Runs the low-stock check again and again while the application is running
public class LowStockBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopes;
    private readonly EmailOptions _options;
    private readonly ILogger<LowStockBackgroundService> _logger;

    public LowStockBackgroundService(
        IServiceScopeFactory scopes,
        IOptions<EmailOptions> options,
        ILogger<LowStockBackgroundService> logger)
    {
        _scopes = scopes;
        _options = options.Value;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_options.Enabled)
        {
            _logger.LogInformation("Low-stock email alerts are disabled.");
            return;
        }

        try
        {
            // Let the application finish starting before the first check
            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);

            var interval = TimeSpan.FromMinutes(Math.Max(_options.CheckIntervalMinutes, 1));
            using var timer = new PeriodicTimer(interval);

            do
            {
                try
                {
                    // A background service lives for the whole run, so every check gets its own scope
                    using var scope = _scopes.CreateScope();
                    var job = scope.ServiceProvider.GetRequiredService<LowStockJob>();
                    await job.RunAsync(stoppingToken);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    // For example the mail server is not running: log it and try again at the next check
                    _logger.LogError(ex, "The low-stock check failed. It will be retried.");
                }
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException)
        {
            // The application is shutting down
        }
    }
}