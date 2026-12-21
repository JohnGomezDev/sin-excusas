declare module 'aes-js' {
  type Bytes = Uint8Array | number[];

  interface AesJs {
    ModeOfOperation: {
      ctr: new (key: Bytes, counter: Bytes) => {
        encrypt(data: Bytes): Uint8Array;
        decrypt(data: Bytes): Uint8Array;
      };
    };
    utils: {
      utf8: {
        toBytes(text: string): Uint8Array;
        fromBytes(bytes: Bytes): string;
      };
    };
  }

  const aesjs: AesJs;
  export = aesjs;
}
