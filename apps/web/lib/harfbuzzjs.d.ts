// harfbuzzjs ships without types; it exports a Promise of the HarfBuzz API.
declare module "harfbuzzjs" {
  const hb: Promise<any>;
  export default hb;
}
