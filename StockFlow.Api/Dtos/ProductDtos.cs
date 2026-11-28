using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

// What we send back to the client
public record ProductDto(
    int Id,
    string Name,
    string Sku,
    decimal Price,
    int Quantity,
    int MinStockLevel,
    bool IsLowStock,
    int CategoryId,
    string? CategoryName);

// What we accept from the client when creating a product
public class CreateProductRequest
{
    [Required, StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(50)]
    public string Sku { get; set; } = string.Empty;

    [Range(0.01, 1000000)]
    public decimal Price { get; set; }

    [Range(0, 1000000)]
    public int Quantity { get; set; }

    [Range(0, 1000000)]
    public int MinStockLevel { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }
}
public class UpdateProductRequest
{
    [Required, StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(50)]
    public string Sku { get; set; } = string.Empty;

    [Range(0.01, 1000000)]
    public decimal Price { get; set; }

    [Range(0, 1000000)]
    public int MinStockLevel { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }
}

public class RestockRequest
{
    [Range(1, 1000000)]
    public int Amount { get; set; }
}