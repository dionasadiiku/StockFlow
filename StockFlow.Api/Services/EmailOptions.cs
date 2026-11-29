namespace StockFlow.Api.Services;

// Read from the "Email" section of the configuration
public class EmailOptions
{
    public const string SectionName = "Email";

    public bool Enabled { get; set; }
    public string Host { get; set; } = "localhost";
    public int Port { get; set; } = 1025;
    public bool UseStartTls { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string FromAddress { get; set; } = "stockflow@localhost";
    public string FromName { get; set; } = "StockFlow";
    public int CheckIntervalMinutes { get; set; } = 5;
}