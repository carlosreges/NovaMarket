const codigos = new Set(["C_01","C_02","C_03","P_01","P_02","P_03","P_04","P_05","P_06","P_07","P_08","P_09","M_01","M_02","M_03","M_04","M_05","A_01","E_01","E_02"]);

export function datosImagenProducto(codigo, imagenOficial) {
  if (imagenOficial && imagenOficial.trim()) {
    return {
      imagen: imagenOficial.trim(),
      imagenIlustrativa: false,
    };
  }

  const disponible = codigos.has(codigo);

  return {
    imagen: disponible
      ? import.meta.env.BASE_URL + "productos/" + codigo + ".webp"
      : "",
    imagenIlustrativa: disponible,
  };
}
