using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class RegisterRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(8)]
    public string Password { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string Role { get; set; } = "Staff";
}

public record AuthResponse(string Token, DateTime ExpiresAt, string Email, string FullName, List<string> Roles);

public record UserDto(string Id, string Email, string FullName, List<string> Roles);