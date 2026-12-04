namespace Gestion.Application.Common;

/// <summary>El recurso pedido no existe → HTTP 404.</summary>
public class NoEncontradoException(string recurso, object id)
    : Exception($"{recurso} con id '{id}' no existe.");

/// <summary>Conflicto con el estado actual (duplicados, concurrencia) → HTTP 409.</summary>
public class ConflictoException(string mensaje) : Exception(mensaje);

/// <summary>Credenciales inválidas → HTTP 401.</summary>
public class NoAutorizadoException(string mensaje) : Exception(mensaje);
