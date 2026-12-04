using Gestion.Application.Common;
using Gestion.Domain.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Gestion.Api.Errores;

/// <summary>
/// Convierte las excepciones en respuestas ProblemDetails (RFC 7807) con el código HTTP correcto,
/// para que los controladores no necesiten try/catch.
/// </summary>
public sealed class ManejadorGlobalErrores(IProblemDetailsService problemDetails, ILogger<ManejadorGlobalErrores> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, titulo, detalle) = exception switch
        {
            NoEncontradoException => (StatusCodes.Status404NotFound, "Recurso no encontrado", exception.Message),
            ReglaNegocioException => (StatusCodes.Status422UnprocessableEntity, "Operación no permitida", exception.Message),
            ConflictoException => (StatusCodes.Status409Conflict, "Conflicto", exception.Message),
            NoAutorizadoException => (StatusCodes.Status401Unauthorized, "No autorizado", exception.Message),
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Conflicto de concurrencia",
                "Los datos cambiaron mientras se procesaba la operación (por ejemplo, otra venta del mismo producto). Intente nuevamente."),
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } =>
                (StatusCodes.Status409Conflict, "Registro duplicado", "Ya existe un registro con esos datos."),
            _ => (StatusCodes.Status500InternalServerError, "Error interno", "Ocurrió un error inesperado.")
        };

        if (status == StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Error no controlado en {Metodo} {Ruta}", context.Request.Method, context.Request.Path);

        context.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = titulo,
                Detail = detalle
            }
        });
    }
}
