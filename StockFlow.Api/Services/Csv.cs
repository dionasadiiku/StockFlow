using System.Text;

namespace StockFlow.Api.Services;

public static class Csv
{
    // Stops a spreadsheet from running a text cell as a formula (CSV injection).
    // Use it for text coming from users, not for numbers.
    public static string Safe(string? value)
    {
        if (string.IsNullOrEmpty(value))
            return string.Empty;

        return "=+-@".Contains(value[0]) ? "'" + value : value;
    }

    // Builds a CSV file. The BOM at the start makes Excel read the UTF-8 text correctly.
    public static byte[] Build(IEnumerable<string> headers, IEnumerable<string[]> rows)
    {
        var sb = new StringBuilder();
        sb.AppendLine(string.Join(",", headers.Select(Quote)));

        foreach (var row in rows)
            sb.AppendLine(string.Join(",", row.Select(Quote)));

        var preamble = new UTF8Encoding(true).GetPreamble();
        var body = new UTF8Encoding(false).GetBytes(sb.ToString());

        return preamble.Concat(body).ToArray();
    }

    // Wraps a cell in quotes when it contains a comma, a quote or a line break
    private static string Quote(string value)
    {
        if (value.IndexOfAny(new[] { ',', '"', '\n', '\r' }) < 0)
            return value;

        return "\"" + value.Replace("\"", "\"\"") + "\"";
    }
}