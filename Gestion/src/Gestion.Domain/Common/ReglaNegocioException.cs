namespace Gestion.Domain.Common;

/// <summary>Se lanza cuando una operación viola una regla de negocio (ej.: stock insuficiente).</summary>
public class ReglaNegocioException(string mensaje) : Exception(mensaje);
