using System.ComponentModel.DataAnnotations;
using Gestion.Application.Common;

namespace Gestion.Application.Clientes;

public record ClienteDto(
    int Id,
    string RazonSocial,
    string NumeroDocumento,
    string? Email,
    string? Telefono,
    string? Direccion,
    bool Activo,
    DateTime FechaCreacion);

public record GuardarClienteDto(
    [Required, MaxLength(200)] string RazonSocial,
    [Required, MaxLength(30)] string NumeroDocumento,
    [EmailAddress, MaxLength(150)] string? Email,
    [MaxLength(30)] string? Telefono,
    [MaxLength(250)] string? Direccion);

public interface IClienteService
{
    Task<ResultadoPaginado<ClienteDto>> ListarAsync(string? buscar, bool incluirInactivos, Paginacion paginacion, CancellationToken ct);
    Task<ClienteDto> ObtenerAsync(int id, CancellationToken ct);
    Task<ClienteDto> CrearAsync(GuardarClienteDto dto, CancellationToken ct);
    Task<ClienteDto> ActualizarAsync(int id, GuardarClienteDto dto, CancellationToken ct);
    Task DesactivarAsync(int id, CancellationToken ct);
}
