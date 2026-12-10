"""Caché en memoria con vencimiento, para no consultar Fabric en cada pedido.

Decisiones:
- En memoria del proceso: no suma servicios (Redis, etc.). Si el backend se reinicia,
  la caché arranca vacía y la primera consulta va a Fabric: no se pierde nada.
- Vencimiento fijo (por defecto 15 minutos): los datos de oro se actualizan pocas
  veces por día, así que un resultado de hasta 15 minutos sigue siendo válido.
- Tamaño máximo: cuando se llena se descarta el resultado usado hace más tiempo, así
  la memoria no crece sin control aunque se pidan muchas combinaciones de filtros.
- Los errores no se guardan: si Fabric falla, el próximo pedido vuelve a intentar.
- La clave es la consulta completa (SQL + parámetros). Como todos los usuarios ven
  los mismos datos (sin permisos por grupo todavía), un resultado sirve para todos.
"""

import threading
import time
from collections import OrderedDict
from collections.abc import Callable, Hashable


class CacheTTL[V]:
    def __init__(
        self,
        segundos: float,
        maximo: int,
        reloj: Callable[[], float] = time.monotonic,
    ) -> None:
        self._segundos = segundos
        self._maximo = maximo
        self._reloj = reloj
        self._datos: OrderedDict[Hashable, tuple[float, V]] = OrderedDict()
        self._candado = threading.Lock()

    @property
    def activa(self) -> bool:
        return self._segundos > 0

    def obtener(self, clave: Hashable, calcular: Callable[[], V]) -> V:
        """Devuelve el valor guardado si sigue vigente; si no, lo calcula y lo guarda.

        `calcular` se ejecuta fuera del candado: una consulta lenta a Fabric no frena
        a los pedidos que ya tienen su resultado en caché. Si dos pedidos iguales
        llegan a la vez con la caché vacía, los dos consultan; es aceptable.
        """
        if not self.activa:
            return calcular()

        ahora = self._reloj()
        with self._candado:
            guardado = self._datos.get(clave)
            if guardado is not None:
                vence, valor = guardado
                if ahora < vence:
                    self._datos.move_to_end(clave)  # usado recién: último en descartarse
                    return valor
                del self._datos[clave]

        valor = calcular()  # si falla, la excepción sube y no se guarda nada

        with self._candado:
            self._datos[clave] = (self._reloj() + self._segundos, valor)
            self._datos.move_to_end(clave)
            while len(self._datos) > self._maximo:
                self._datos.popitem(last=False)
        return valor

    def limpiar(self) -> None:
        with self._candado:
            self._datos.clear()

    def __len__(self) -> int:
        with self._candado:
            return len(self._datos)
