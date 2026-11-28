using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Dtos;
using StockFlow.Api.Services;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _users;
    private readonly TokenService _tokens;

    public AuthController(UserManager<ApplicationUser> users, TokenService tokens)
    {
        _users = users;
        _tokens = tokens;
    }

    // POST /api/auth/login
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var user = await _users.FindByEmailAsync(request.Email);

        // Same message for an unknown email and a wrong password, so nobody can discover which emails exist
        if (user is null || !await _users.CheckPasswordAsync(user, request.Password))
            return Unauthorized("Invalid email or password.");

        var roles = await _users.GetRolesAsync(user);
        var (token, expiresAt) = _tokens.CreateToken(user, roles);

        return new AuthResponse(token, expiresAt, user.Email ?? string.Empty, user.FullName, roles.ToList());
    }

    // GET /api/auth/me
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await _users.GetUserAsync(User);
        if (user is null)
            return Unauthorized();

        var roles = await _users.GetRolesAsync(user);
        return new UserDto(user.Id, user.Email ?? string.Empty, user.FullName, roles.ToList());
    }

    // POST /api/auth/register (only an Admin can create users)
    [HttpPost("register")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserDto>> Register(RegisterRequest request)
    {
        if (!IdentitySeeder.Roles.Contains(request.Role))
            return BadRequest("Role must be Admin or Staff.");

        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            FullName = request.FullName,
            EmailConfirmed = true
        };

        var result = await _users.CreateAsync(user, request.Password);
        if (!result.Succeeded)
            return BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));

        await _users.AddToRoleAsync(user, request.Role);

        return new UserDto(user.Id, user.Email, user.FullName, new List<string> { request.Role });
    }

    // GET /api/auth/users (only an Admin can list users)
    [HttpGet("users")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<UserDto>>> GetUsers()
    {
        var users = await _users.Users.AsNoTracking().ToListAsync();
        var result = new List<UserDto>();

        foreach (var user in users)
        {
            var roles = await _users.GetRolesAsync(user);
            result.Add(new UserDto(user.Id, user.Email ?? string.Empty, user.FullName, roles.ToList()));
        }

        return result;
    }
}