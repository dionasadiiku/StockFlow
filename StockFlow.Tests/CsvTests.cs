using System.Text;
using StockFlow.Api.Services;

namespace StockFlow.Tests;

public class CsvTests
{
    [Fact]
    public void Safe_PrefixesTextThatCouldRunAsAFormula()
    {
        Assert.Equal("'=SUM(A1)", Csv.Safe("=SUM(A1)"));
        Assert.Equal("'+1", Csv.Safe("+1"));
        Assert.Equal("'@user", Csv.Safe("@user"));
    }

    [Fact]
    public void Safe_LeavesNormalTextAlone_AndHandlesEmptyValues()
    {
        Assert.Equal("Laptop", Csv.Safe("Laptop"));
        Assert.Equal(string.Empty, Csv.Safe(null));
        Assert.Equal(string.Empty, Csv.Safe(""));
    }

    [Fact]
    public void Build_QuotesCellsWithCommasAndQuotes()
    {
        var bytes = Csv.Build(new[] { "Name" }, new[] { new[] { "A, \"B\"" } });
        var text = Encoding.UTF8.GetString(bytes);

        Assert.Contains("\"A, \"\"B\"\"\"", text);
    }

    [Fact]
    public void Build_WritesHeadersAndRows()
    {
        var bytes = Csv.Build(new[] { "Id", "Name" }, new[] { new[] { "1", "Mouse" } });
        var text = Encoding.UTF8.GetString(bytes);

        Assert.Contains("Id,Name", text);
        Assert.Contains("1,Mouse", text);
    }
}