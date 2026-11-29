using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

public record SupplierDto(int Id, string Name, string? Email, string? Phone);

// Used for both creating and updating a supplier
public class SupplierRequest
{
    [Required, StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [EmailAddress, StringLength(256)]
    public string? Email { get; set; }

    [StringLength(50)]
    public string? Phone { get; set; }
}