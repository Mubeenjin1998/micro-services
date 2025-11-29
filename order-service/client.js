import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

// User Service Client
const USER_PROTO_PATH = "../user-service/user.proto";
const userPackageDef = protoLoader.loadSync(USER_PROTO_PATH);
export const userProto = grpc.loadPackageDefinition(userPackageDef);

export const userClient = new userProto.UserService(
  "localhost:5001",
  grpc.credentials.createInsecure()
);

// Product Service Client
const PRODUCT_PROTO_PATH = "../product-service/product.proto";
const productPackageDef = protoLoader.loadSync(PRODUCT_PROTO_PATH);
export const productProto = grpc.loadPackageDefinition(productPackageDef);

export const productClient = new productProto.ProductService(
  "localhost:5003",
  grpc.credentials.createInsecure()
);

