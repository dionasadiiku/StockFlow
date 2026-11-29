using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Api.Services;

// One low-stock check: who receives the alert, then the notifier does the work
public class LowStockJob
{
    private readonly UserManager<ApplicationUser> _users;
    private readonly LowStockNotifier _notifier;
    private readonly EmailOptions _options;
    private readonly ILogger<LowStockJob> _logger;

    public LowStockJob(
        UserManager<ApplicationUser> users,
        LowStockNotifier notifier,
        IOptions<EmailOptions> options,
        ILogger<LowStockJob> logger)
    {
        _users = users;
        _notifier = notifier;
        _options = options.Value;
        _logger = logger;
    }

    public bool Enabled => _options.Enabled;

    public async Task<int> RunAsync(CancellationToken ct = default)
    {
        if (!_options.Enabled)
        {
            _logger.LogInformation("Email alerts are disabled.");
            return 0;
        }

        // The alert goes to every Admin
        var admins = await _users.GetUsersInRoleAsync("Admin");
        var emails = admins
            .Select(a => a.Email)
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e!)
            .ToList();

        if (emails.Count == 0)
        {
            _logger.LogWarning("There is no admin with an email address, so no alert was sent.");
            return 0;
        }

        return await _notifier.NotifyAsync(emails, ct);
    }
}