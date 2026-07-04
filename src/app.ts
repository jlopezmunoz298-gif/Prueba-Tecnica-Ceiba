import express from "express";
import helmet from "helmet";
import productRoutes from "./routes/product.routes";
import inventarioRoutes from "./routes/inventario.routes";
import movimientoInventarioRoutes from "./routes/movimiento-inventario.routes";
import alertaRoutes from "./routes/alerta.routes";
import ordenCompraRoutes from "./routes/orden-compra.routes";
import errorHandler from "./middlewares/errorHandler";

const app = express();

app.use(helmet());
app.use(express.json());
//Registro de rutas
app.use("/products", productRoutes);
app.use("/inventario", inventarioRoutes);
app.use("/movimientos-producto", movimientoInventarioRoutes);
app.use("/alertas", alertaRoutes);
app.use("/ordenes", ordenCompraRoutes);

//Manejo de errores
app.use(errorHandler);

app.get("/", (_, res) => {
  res.send("API funcionando");
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});
