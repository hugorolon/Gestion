using System.Security.Claims;
using Gestion.Application.Auth;
using Gestion.Domain.Usuarios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gestion.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(IAuthService auth) : ControllerBase
{
    /// <summary>Inicia sesión y devuelve el token JWT.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    public Task<TokenDto> Login(LoginDto dto, CancellationToken ct) => auth.LoginAsync(dto, ct);

    /// <summary>
    /// Registra un usuario. Si la base está vacía, el primer usuario se crea como Admin sin login.
    /// Después, solo un Admin puede registrar usuarios.
    /// </summary>
    [HttpPost("usuarios")]
    [AllowAnonymous]
    public async Task<ActionResult<UsuarioDto>> Registrar(RegistrarUsuarioDto dto, CancellationToken ct)
    {
        var esPrimerUsuario = !await auth.ExistenUsuariosAsync(ct);

        if (!esPrimerUsuario && !User.IsInRole(Roles.Admin))
            return User.Identity?.IsAuthenticated == true ? Forbid() : Unauthorized();

        var usuario = await auth.RegistrarAsync(dto, forzarAdmin: esPrimerUsuario, ct);
        return StatusCode(StatusCodes.Status201Created, usuario);
    }

    [HttpGet("usuarios")]
    [Authorize(Roles = Roles.Admin)]
    public Task<IReadOnlyList<UsuarioDto>> Listar(CancellationToken ct) => auth.ListarAsync(ct);

    /// <summary>Datos del usuario autenticado (útil para el frontend).</summary>
    [HttpGet("yo")]
    [Authorize]
    public IActionResult Yo() => Ok(new
    {
        Id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub"),
        NombreUsuario = User.Identity?.Name,
        Rol = User.FindFirstValue(ClaimTypes.Role)
    });
}
