# 📋 Instrucciones Paso a Paso para Windows

## 1️⃣ Descargar e Instalar Node.js

### Paso 1: Descargar Node.js
- Ve a https://nodejs.org/
- Descarga la versión **LTS** (Long Term Support) - la versión recomendada
- Ejecuta el instalador (archivo `.msi`)

### Paso 2: Instalar Node.js
1. Haz doble clic en el instalador descargado
2. Haz clic en **"Next"** en la ventana de bienvenida
3. Acepta los términos de licencia
4. Elige la carpeta de instalación (puedes dejar la predeterminada)
5. En "Tools for Native Modules" deja todo como está
6. Haz clic en **"Install"** y espera a que se complete
7. Haz clic en **"Finish"**

### Paso 3: Verificar la instalación
Abre **PowerShell** o **Símbolo del sistema** y ejecuta:

```powershell
node --version
npm --version
```

Deberías ver algo como:
```
v18.16.0
9.6.7
```

Si ves números de versión, ¡Node.js está instalado correctamente! ✅

---

## 2️⃣ Instalar Dependencias del Proyecto

### Paso 1: Abrir PowerShell en la carpeta del proyecto
1. Navega a la carpeta `c:\Users\Admin\Downloads\jo`
2. Haz clic derecho en la carpeta vacía
3. Selecciona **"Abrir PowerShell aquí"** (o "Open PowerShell window here")

O simplemente escribe en PowerShell:
```powershell
cd c:\Users\Admin\Downloads\jo
```

### Paso 2: Instalar las dependencias
Ejecuta este comando:

```powershell
npm install
```

Verás que se descarga un montón de archivos. Espera a que termine. Esto puede tomar 1-2 minutos.

Una vez que termine, deberías ver:
```
added X packages in 1m
```

---

## 3️⃣ Iniciar el Servidor

### Opción A: Modo normal
Ejecuta en PowerShell:

```powershell
npm start
```

Verás algo como:
```
Servidor ejecutándose en http://localhost:3000
Credenciales por defecto:
Usuario: Jonathan Castillo
Contraseña: AlfaDRagon3
```

¡El servidor está corriendo! ✅

### Opción B: Modo desarrollo (con auto-reload)
Si instalaste `nodemon` (desarrollo automático):

```powershell
npm run dev
```

Esto reiniciará el servidor automáticamente cuando hagas cambios.

---

## 4️⃣ Acceder a la Aplicación

### En tu navegador favorito:
1. **Login**: http://localhost:3000
2. **Admin (registrar usuarios)**: http://localhost:3000/admin

---

## 5️⃣ Parar el Servidor

Para detener el servidor en cualquier momento:
- Presiona **Ctrl + C** en PowerShell
- Responde **"S"** (Sí) si te pregunta

---

## 🔧 Solución de Problemas

### Problema: "npm no es reconocido"
**Solución**: 
- Reinicia PowerShell o la terminal
- O reinicia tu computadora después de instalar Node.js

### Problema: "Puerto 3000 ya está en uso"
**Solución**: 
1. Edita el archivo `server.js`
2. Busca la línea: `const PORT = 3000;`
3. Cambia a otro puerto: `const PORT = 3001;`
4. Reinicia el servidor

### Problema: "Error: Cannot find module 'express'"
**Solución**:
- Asegúrate de estar en la carpeta correcta (`c:\Users\Admin\Downloads\jo`)
- Ejecuta `npm install` nuevamente

### Problema: "Base de datos corrupta"
**Solución**:
1. Busca el archivo `ahorramas.db` en la carpeta del proyecto
2. Elimínalo (o renómbralo)
3. Reinicia el servidor - se creará una nueva base de datos automáticamente

---

## 📚 Comando útiles

| Comando | Qué hace |
|---------|----------|
| `npm install` | Instala las dependencias |
| `npm start` | Inicia el servidor |
| `npm run dev` | Inicia con auto-reload |
| `node --version` | Muestra versión de Node.js |
| `npm --version` | Muestra versión de npm |

---

## ✨ ¡Listo!

Ahora puedes acceder a:
- **App principal**: http://localhost:3000
- **Panel de admin**: http://localhost:3000/admin

Usa las credenciales:
- **Usuario**: Jonathan Castillo
- **Contraseña**: AlfaDRagon3

¡Disfruta! 🎉
