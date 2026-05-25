# AhorraMás Pro - Guía de Instalación y Uso

## Características Principales

✅ **Login estilizado** con validación de credenciales  
✅ **Modo oscuro** controlado por botón en la página principal  
✅ **Base de datos SQLite** para guardar credenciales de forma segura  
✅ **Servidor Express** para validación remota de usuarios  
✅ **Fallback local** si el servidor no está disponible  

---

## Instalación y Uso

### Opción 1: Con Servidor Node.js (Recomendado)

#### Paso 1: Instalar Node.js
Si no tienes Node.js instalado, descárgalo desde https://nodejs.org/

#### Paso 2: Instalar dependencias
Abre PowerShell en la carpeta del proyecto y ejecuta:
```powershell
npm install
```

#### Paso 3: Iniciar el servidor
```powershell
npm start
```

Verás en la consola:
```
Servidor ejecutándose en http://localhost:3000
Credenciales por defecto:
Usuario: Jonathan Castillo
Contraseña: AlfaDRagon3
```

#### Paso 4: Acceder a la aplicación
Abre tu navegador e ir a: **http://localhost:3000**

---

### Opción 2: Sin Servidor (Archivo Local)

Si prefieres no instalar Node.js, simplemente abre:  
`Ahorro_pro_2.0.html` directamente en tu navegador (file://)

La aplicación funcionará con validación local sin base de datos.

---

## Credenciales por Defecto

| Campo | Valor |
|-------|-------|
| **Usuario** | Jonathan Castillo |
| **Contraseña** | AlfaDRagon3 |

---

## Características de Login

- ✅ Validación de credenciales contra SQLite
- ✅ Fallback a validación local si no hay servidor
- ✅ Mensajes de error claros
- ✅ Sesión persistente durante la navegación
- ✅ Diseño moderno con animaciones suaves

---

## Características de Modo Oscuro

- 🌙 **Botón toggle** en la barra de herramientas
- 📱 **Colores adaptados** para mejor legibilidad
- 💾 **Guarda preferencia** en localStorage
- ⚡ **Se activa solo con el botón** de la página principal

---

## Estructura de Archivos

```
jo/
├── Ahorro_pro_2.0.html    # HTML principal
├── style.css              # Estilos (incluye dark mode)
├── script.js              # JavaScript con login y dark mode
├── server.js              # Servidor Express + SQLite
├── package.json           # Dependencias Node.js
├── ahorramas.db           # Base de datos SQLite (se crea automáticamente)
└── README.md              # Este archivo
```

---

## Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript Vanilla
- **Backend**: Node.js, Express.js
- **Base de Datos**: SQLite3
- **Seguridad**: Hash SHA-256 para contraseñas

---

## Solución de Problemas

### "Servidor no disponible"
Si ves este mensaje, el servidor Express no está corriendo.  
Ejecuta `npm start` en PowerShell en la carpeta del proyecto.

### "Puerto 3000 en uso"
Si el puerto 3000 está ocupado, cambia el puerto en `server.js`:
```javascript
const PORT = 3001; // Cambia a otro puerto
```

### Base de datos corrupta
Elimina el archivo `ahorramas.db` y reinicia el servidor.  
Se creará una nueva base de datos automáticamente.

---

## Funcionalidades Futuras

- 📊 Agregar más usuarios a la base de datos
- 🔐 Implementar JWT tokens
- 💾 Sincronización en la nube
- 📱 Versión móvil

---

## Nota Importante

**Sin servidor (archivo local):**
- Las credenciales se validan localmente sin base de datos
- No hay registro de usuarios
- La contraseña está en el código (no recomendado para producción)

**Con servidor:**
- Las credenciales se guardan de forma segura en SQLite
- Se puede agregar nuevo usuarios
- Las contraseñas se cifran con SHA-256
- Mucho más seguro para producción

---

¡Disfruta usando AhorraMás Pro! 💰
