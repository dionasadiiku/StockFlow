# Stage 1: build the app using the .NET SDK
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy only the project files first, so the restore step can be cached
COPY StockFlow.Api/StockFlow.Api.csproj StockFlow.Api/
COPY StockFlow.Domain/StockFlow.Domain.csproj StockFlow.Domain/
COPY StockFlow.Infrastructure/StockFlow.Infrastructure.csproj StockFlow.Infrastructure/
RUN dotnet restore StockFlow.Api/StockFlow.Api.csproj

# Copy the rest of the code and publish
COPY . .
RUN dotnet publish StockFlow.Api/StockFlow.Api.csproj -c Release -o /app/publish --no-restore

# Stage 2: run the app using the smaller ASP.NET runtime image
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "StockFlow.Api.dll"]