
import {
  obtenerUsuarios,
  obtenerUsuario,
  crearUsuario,
  actualizarUsuario,
  modificarUsuario,
  eliminarUsuario,
} from "./services/user.service";

async function main() {
  try {
    // 1. READ: listar usuarios
    console.log("\n========== LISTAR USUARIOS ==========");

    const usuarios = await obtenerUsuarios();

    console.log(usuarios.data);

    // 2. READ: consultar un usuario
    console.log("\n========== OBTENER USUARIO ==========");

    const usuario = await obtenerUsuario(2);

    console.log(usuario);

    // 3. CREATE: crear usuario
    console.log("\n========== CREAR USUARIO ==========");

    const nuevoUsuario = await crearUsuario({
      name: "Jose",
      job: "Backend Developer",
    });

    console.log(nuevoUsuario);

    // 4. UPDATE: actualizar usuario
    console.log("\n========== ACTUALIZAR USUARIO ==========");

    const usuarioActualizado = await actualizarUsuario(2, {
      name: "Jose Caceres",
      job: "Full Stack Developer",
    });

    console.log(usuarioActualizado);

    // 5. PATCH: modificar parcialmente
    console.log("\n========== MODIFICAR USUARIO ==========");

    const usuarioModificado = await modificarUsuario(2, {
      job: "Software Engineer",
    });

    console.log(usuarioModificado);

    // 6. DELETE: eliminar usuario
    console.log("\n========== ELIMINAR USUARIO ==========");

    await eliminarUsuario(2);

    console.log("Usuario eliminado correctamente");

  } catch (error) {
    console.error("Ocurrió un error:", error);
  }
}

main();
