using System.ComponentModel.DataAnnotations;

namespace Gestion.Application.Auth;

public record LoginDto([Required] string NombreUsuario, [Required] string Password);

public record RegistrarUsuarioDto(
    [Required, MaxLength(50)] string NombreUsuario,
    [Required, MaxLength(150)] string NombreCompleto,
    [Required, MinLength(8)] string Password,
    [Required] string Rol);

public record UsuarioDto(int Id, string NombreUsuario, string NombreCompleto, string Rol, bool Activo);

public record TokenDto(string AccessToken, DateTime ExpiraEn, UsuarioDto Usuario);

/// <summary>Genera el JWT. Se implementa en la API, que es la que conoce la configuración de JWT.</summary>
public interface ITokenService
{
    (string Token, DateTime ExpiraEn) Generar(UsuarioDto usuario);
}

public interface IAuthService
{
    Task<TokenDto> LoginAsync(LoginDto dto, CancellationToken ct);

    /// <summary>Si todavía no hay usuarios, el primero se crea como Admin sin requerir login.</summary>
    Task<bool> ExistenUsuariosAsync(CancellationToken ct);

    Task<UsuarioDto> RegistrarAsync(RegistrarUsuarioDto dto, bool forzarAdmin, CancellationToken ct);
    Task<IReadOnlyList<UsuarioDto>> ListarAsync(CancellationToken ct);
}
