using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.Dtos;

// What we send back to the client
public record CategoryDto(int Id, string Name);

// What we accept from the client when creating a category
public class CreateCategoryRequest
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;
}