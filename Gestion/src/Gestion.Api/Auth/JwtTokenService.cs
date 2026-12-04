using System.Security.Claims;
using System.Text;
using Gestion.Application.Auth;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Gestion.Api.Auth;

public class JwtOptions
{
    public const string Seccion = "Jwt";

    public string Emisor { get; set; } = string.Empty;
    public string Audiencia { get; set; } = string.Empty;

    /// <summary>Clave secreta (mínimo 32 caracteres). En producción, en variables de entorno o user-secrets.</summary>
    public string Clave { get; set; } = string.Empty;

    public int MinutosExpiracion { get; set; } = 480;

    public SymmetricSecurityKey ObtenerClaveFirma() => new(Encoding.UTF8.GetBytes(Clave));
}

public class JwtTokenService(IOptions<JwtOptions> opciones) : ITokenService
{
    private readonly JsonWebTokenHandler _handler = new();

    public (string Token, DateTime ExpiraEn) Generar(UsuarioDto usuario)
    {
        var config = opciones.Value;
        var expira = DateTime.UtcNow.AddMinutes(config.MinutosExpiracion);

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = config.Emisor,
            Audience = config.Audiencia,
            Expires = expira,
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
                new Claim(ClaimTypes.Name, usuario.NombreUsuario),
                new Claim(ClaimTypes.Role, usuario.Rol)
            }),
            SigningCredentials = new SigningCredentials(config.ObtenerClaveFirma(), SecurityAlgorithms.HmacSha256)
        };

        return (_handler.CreateToken(descriptor), expira);
    }
}
