using Microsoft.AspNetCore.Identity;

namespace StockFlow.Infrastructure.Identity;

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
}