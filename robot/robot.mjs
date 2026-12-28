var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http = __require("http");
    var net = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL3 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL3) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL3(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL3(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL3(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish2() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// node_modules/ws/wrapper.mjs
var wrapper_exports = {};
__export(wrapper_exports, {
  PerMessageDeflate: () => import_permessage_deflate.default,
  Receiver: () => import_receiver.default,
  Sender: () => import_sender.default,
  WebSocket: () => import_websocket.default,
  WebSocketServer: () => import_websocket_server.default,
  createWebSocketStream: () => import_stream.default,
  default: () => wrapper_default,
  extension: () => import_extension.default,
  subprotocol: () => import_subprotocol.default
});
var import_stream, import_extension, import_permessage_deflate, import_receiver, import_sender, import_subprotocol, import_websocket, import_websocket_server, wrapper_default;
var init_wrapper = __esm({
  "node_modules/ws/wrapper.mjs"() {
    import_stream = __toESM(require_stream(), 1);
    import_extension = __toESM(require_extension(), 1);
    import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
    import_receiver = __toESM(require_receiver(), 1);
    import_sender = __toESM(require_sender(), 1);
    import_subprotocol = __toESM(require_subprotocol(), 1);
    import_websocket = __toESM(require_websocket(), 1);
    import_websocket_server = __toESM(require_websocket_server(), 1);
    wrapper_default = import_websocket.default;
  }
});

// src/robot/main.ts
import { readFile } from "node:fs/promises";

// src/engine/marketData.ts
var TIMEFRAME_SECONDS = {
  M1: 60,
  M5: 300,
  M15: 900,
  M30: 1800,
  H1: 3600,
  H2: 7200,
  H4: 14400,
  H8: 28800,
  H12: 43200,
  D1: 86400,
  W1: 604800
};
function validateCandles(candles, timeframe, evalEpochSec, weekendClosed = true) {
  const frameSec = TIMEFRAME_SECONDS[timeframe];
  const fatalErrors = [];
  const warnings = [];
  let missingGaps = 0;
  let duplicateTimestamps = 0;
  let outOfOrderCount = 0;
  let invalidOhlcCount = 0;
  let prevT = null;
  for (let i = 0; i < candles.length; i++) {
    const k = candles[i];
    const okNums = Number.isFinite(k.o) && Number.isFinite(k.h) && Number.isFinite(k.l) && Number.isFinite(k.c);
    if (!okNums || k.l <= 0 || k.h < k.l || k.h < Math.max(k.o, k.c) || k.l > Math.min(k.o, k.c)) {
      invalidOhlcCount++;
      if (fatalErrors.length < 5) fatalErrors.push(`Candle ${i} has invalid OHLC values.`);
    }
    if (k.t !== void 0) {
      if (!Number.isFinite(k.t)) {
        if (fatalErrors.length < 5) fatalErrors.push(`Candle ${i} has non-numeric timestamp.`);
      } else if (prevT !== null) {
        if (k.t === prevT) {
          duplicateTimestamps++;
          if (fatalErrors.length < 5) fatalErrors.push(`Duplicate candle timestamp ${k.t} at index ${i}.`);
        } else if (k.t < prevT) {
          outOfOrderCount++;
          if (fatalErrors.length < 5) fatalErrors.push(`Out-of-order candle timestamp at index ${i}.`);
        } else if (k.t - prevT > frameSec * 1.5) {
          const isWeekendGap = weekendClosed && timeframe !== "W1" && k.t - prevT <= 55 * 3600 && new Date(prevT * 1e3).getUTCDay() >= 5;
          if (!isWeekendGap) missingGaps++;
        }
      }
      prevT = k.t;
    }
  }
  if (missingGaps > 0) {
    warnings.push(`${missingGaps} gap(s) larger than one ${timeframe} bar detected. Never filled synthetically.`);
  }
  let stale = false;
  let staleReason = null;
  if (evalEpochSec !== void 0 && candles.length > 0 && candles[candles.length - 1].t !== void 0) {
    const lastClose = candles[candles.length - 1].t + frameSec;
    const lag = evalEpochSec - lastClose;
    const threshold = Math.max(3600, frameSec * 2);
    if (lag > threshold) {
      stale = true;
      staleReason = `Last closed ${timeframe} bar ended ${Math.round(lag / 60)}m ago (market closed or stale feed).`;
    }
  }
  return {
    clean: fatalErrors.length === 0,
    timeframeChecked: timeframe,
    candleCount: candles.length,
    fatalErrors,
    warnings,
    missingGaps,
    duplicateTimestamps,
    outOfOrderCount,
    invalidOhlcCount,
    stale,
    staleReason
  };
}
function splitClosed(c, frame, nowEpochSec) {
  if (!c.length) return { closed: [] };
  const sec = TIMEFRAME_SECONDS[frame];
  const last = c[c.length - 1];
  if (last.t !== void 0 && last.t + sec > nowEpochSec) {
    return { closed: c.slice(0, -1), forming: last };
  }
  return { closed: c };
}
function aggregateToH2(h1, nowEpochSec) {
  const out = [];
  let bucket = NaN;
  for (const k of h1) {
    if (k.t === void 0) continue;
    const b = Math.floor(k.t / 7200) * 7200;
    const last = out[out.length - 1];
    if (last && b === bucket) {
      last.h = Math.max(last.h, k.h);
      last.l = Math.min(last.l, k.l);
      last.c = k.c;
      if (k.v !== void 0) last.v = (last.v ?? 0) + k.v;
    } else {
      out.push({ o: k.o, h: k.h, l: k.l, c: k.c, t: b, v: k.v });
      bucket = b;
    }
  }
  if (nowEpochSec !== void 0 && out.length) {
    const last = out[out.length - 1];
    if (last.t !== void 0 && last.t + 7200 > nowEpochSec) {
      return { closed: out.slice(0, -1), forming: last };
    }
  }
  return { closed: out };
}
function aggregateToWeekly(d1, nowEpochSec) {
  const out = [];
  let key = NaN;
  for (const k of d1) {
    if (k.t === void 0) continue;
    const w = Math.floor((k.t / 86400 + 4) / 7);
    const weekStart = (w * 7 - 4) * 86400;
    const last = out[out.length - 1];
    if (last && w === key) {
      last.h = Math.max(last.h, k.h);
      last.l = Math.min(last.l, k.l);
      last.c = k.c;
      if (k.v !== void 0) last.v = (last.v ?? 0) + k.v;
    } else {
      out.push({ o: k.o, h: k.h, l: k.l, c: k.c, t: weekStart, v: k.v });
      key = w;
    }
  }
  if (nowEpochSec !== void 0 && out.length) {
    const last = out[out.length - 1];
    if (last.t !== void 0 && last.t + 604800 > nowEpochSec) {
      return { closed: out.slice(0, -1), forming: last };
    }
  }
  return { closed: out };
}

// src/engine/markets.ts
var fx = (id, group, pips) => {
  const jpy = id.endsWith("JPY");
  const pipSize = jpy ? 0.01 : 1e-4;
  const tickSize = jpy ? 1e-3 : 1e-5;
  return {
    id,
    displayName: id,
    assetClass: "FOREX",
    group,
    feed: "frx" + id,
    decimals: jpy ? 3 : 5,
    pipSize,
    tickSize,
    contractSize: 1e5,
    quoteCurrency: id.slice(3),
    cost: pips * pipSize,
    weekendClosed: true,
    sessionProfile: "FX_24_5",
    calibration: {
      minMovePct: jpy ? 0.22 : 0.2,
      touchAtr: 0.15,
      breakBodyAtr: 0.55,
      gapMinAtr: 0.1,
      fxRiskPips: [5, 10]
    }
  };
};
var MARKETS = [
  // Metals / Commodities
  {
    id: "XAUUSD",
    displayName: "Gold / USD",
    assetClass: "METALS",
    group: "Metals",
    feed: "frxXAUUSD",
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.01,
    contractSize: 100,
    quoteCurrency: "USD",
    cost: 0.4,
    weekendClosed: true,
    sessionProfile: "METALS_23_5",
    calibration: { minMovePct: 0.35, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["GOLD", "XAU/USD"]
  },
  {
    id: "XAGUSD",
    displayName: "Silver / USD",
    assetClass: "METALS",
    group: "Metals",
    feed: "frxXAGUSD",
    decimals: 3,
    pipSize: 0.01,
    tickSize: 1e-3,
    contractSize: 5e3,
    quoteCurrency: "USD",
    cost: 0.04,
    weekendClosed: true,
    sessionProfile: "METALS_23_5",
    calibration: { minMovePct: 0.45, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["SILVER", "XAG/USD"]
  },
  // Crypto (24/7, higher volatility threshold)
  {
    id: "BTCUSD",
    displayName: "Bitcoin / USD",
    assetClass: "CRYPTO",
    group: "Crypto",
    feed: "cryBTCUSD",
    decimals: 2,
    pipSize: 1,
    tickSize: 0.01,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 40,
    weekendClosed: false,
    sessionProfile: "CRYPTO_24_7",
    calibration: { minMovePct: 0.8, touchAtr: 0.22, breakBodyAtr: 0.65, gapMinAtr: 0.15, fxRiskPips: null },
    names: ["BITCOIN", "BTCUSDT", "XBTUSD"]
  },
  {
    id: "ETHUSD",
    displayName: "Ethereum / USD",
    assetClass: "CRYPTO",
    group: "Crypto",
    feed: "cryETHUSD",
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.01,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 3,
    weekendClosed: false,
    sessionProfile: "CRYPTO_24_7",
    calibration: { minMovePct: 0.9, touchAtr: 0.22, breakBodyAtr: 0.65, gapMinAtr: 0.15, fxRiskPips: null },
    names: ["ETHEREUM", "ETHUSDT"]
  },
  // Market Indices (Section 2 & pp. 94-95)
  {
    id: "US30",
    displayName: "Wall Street 30 (US30)",
    assetClass: "INDICES",
    group: "Indices",
    feed: "OTC_DJI",
    decimals: 2,
    pipSize: 1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 4,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.3, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["DJ30", "DOW", "WS30", "DJI", "WALL STREET 30"]
  },
  {
    id: "US100",
    displayName: "US Tech 100 (NAS100)",
    assetClass: "INDICES",
    group: "Indices",
    feed: "OTC_NDX",
    decimals: 2,
    pipSize: 1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 2.5,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.35, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["NAS100", "USTEC", "NDX", "US TECH 100"]
  },
  {
    id: "US500",
    displayName: "US 500 (SPX500)",
    assetClass: "INDICES",
    group: "Indices",
    feed: "OTC_SPC",
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 0.8,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.28, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["SPX500", "SP500", "S&P 500", "US 500"]
  },
  {
    id: "US2000",
    displayName: "US Small Cap 2000 (US2000)",
    assetClass: "INDICES",
    group: "Indices",
    /** Deriv public feed does not reliably expose Russell 2000; resolves only via broker/CSV upload */
    feed: null,
    decimals: 2,
    pipSize: 0.1,
    tickSize: 0.1,
    contractSize: 1,
    quoteCurrency: "USD",
    cost: 0.8,
    weekendClosed: true,
    sessionProfile: "US_INDICES",
    calibration: { minMovePct: 0.35, touchAtr: 0.18, breakBodyAtr: 0.6, gapMinAtr: 0.12, fxRiskPips: null },
    names: ["RUSSELL", "RUT", "US 2000"]
  },
  // Forex Majors
  fx("EURUSD", "Major pairs", 1.2),
  fx("GBPUSD", "Major pairs", 1.6),
  fx("USDJPY", "Major pairs", 1.5),
  fx("USDCHF", "Major pairs", 1.8),
  fx("USDCAD", "Major pairs", 1.9),
  fx("AUDUSD", "Major pairs", 1.5),
  fx("NZDUSD", "Major pairs", 1.9),
  // Forex Crosses
  fx("EURGBP", "Cross pairs", 1.8),
  fx("EURJPY", "Cross pairs", 2.2),
  fx("GBPJPY", "Cross pairs", 3),
  fx("AUDJPY", "Cross pairs", 2.4),
  fx("NZDJPY", "Cross pairs", 2.8),
  fx("EURAUD", "Cross pairs", 2.8),
  fx("EURCAD", "Cross pairs", 2.8),
  fx("EURCHF", "Cross pairs", 2.2),
  fx("EURNZD", "Cross pairs", 3.8),
  fx("GBPAUD", "Cross pairs", 3.5),
  fx("GBPCAD", "Cross pairs", 3.6),
  fx("GBPCHF", "Cross pairs", 3),
  fx("GBPNZD", "Cross pairs", 4.6),
  fx("AUDCAD", "Cross pairs", 2.6),
  fx("AUDCHF", "Cross pairs", 2.6),
  fx("AUDNZD", "Cross pairs", 2.8)
];
var MARKET_OPTIONS = MARKETS.map((m) => ({ value: m.id, label: m.id, group: m.group }));
var market = (id) => MARKETS.find((m) => m.id === id);
var isCrypto = (id) => market(id)?.assetClass === "CRYPTO";
var DEFAULT_CUSTOM_MARKET = {
  id: "OTHER",
  displayName: "Custom Instrument",
  assetClass: "FOREX",
  group: "Major pairs",
  feed: null,
  decimals: 5,
  pipSize: 1e-4,
  tickSize: 1e-5,
  contractSize: 1e5,
  quoteCurrency: "USD",
  cost: 0,
  weekendClosed: true,
  sessionProfile: "FX_24_5",
  calibration: { minMovePct: 0.2, touchAtr: 0.16, breakBodyAtr: 0.55, gapMinAtr: 0.1, fxRiskPips: null }
};
function brokerSymbol(id, available) {
  const clean = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const wanted = [id, ...market(id)?.names ?? []].map(clean);
  for (const w of wanted) {
    const exact = available.find((s) => s === w) ?? available.find((s) => clean(s) === w);
    if (exact) return exact;
    const near = available.filter((s) => clean(s).startsWith(w) && clean(s).length - w.length <= 5).sort((a, b) => a.length - b.length);
    if (near[0]) return near[0];
  }
  return void 0;
}

// src/engine/primitives.ts
function atrSeries(c, period = 14) {
  const out = [];
  let a = 0;
  for (let i = 0; i < c.length; i++) {
    const tr = i ? Math.max(c[i].h - c[i].l, Math.abs(c[i].h - c[i - 1].c), Math.abs(c[i].l - c[i - 1].c)) : c[i].h - c[i].l;
    a = i < period ? (a * i + tr) / (i + 1) : (a * (period - 1) + tr) / period;
    out.push(a);
  }
  return out;
}
function detectCausalPivots(c, left = 5, right = 5, anchor = "wick", upto = c.length - 1) {
  const hi = c.map((k) => anchor === "wick" ? k.h : Math.max(k.o, k.c));
  const lo = c.map((k) => anchor === "wick" ? k.l : Math.min(k.o, k.c));
  const out = [];
  const limit = Math.min(upto, c.length - 1);
  for (let i = left; i + right <= limit; i++) {
    let isH = true;
    let isL = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (j < i) {
        if (hi[j] >= hi[i]) isH = false;
        if (lo[j] <= lo[i]) isL = false;
      } else {
        if (hi[j] > hi[i]) isH = false;
        if (lo[j] < lo[i]) isL = false;
      }
    }
    if (isH) out.push({ type: "H", index: i, time: c[i].t ?? null, price: hi[i], confirmedAt: i + right });
    if (isL) out.push({ type: "L", index: i, time: c[i].t ?? null, price: lo[i], confirmedAt: i + right });
  }
  return out;
}
function filterStructuralSwings(pivots2, minMovePct) {
  const out = [];
  for (const p of pivots2) {
    const last = out[out.length - 1];
    if (!last) {
      out.push(p);
    } else if (p.type === last.type) {
      if (p.type === "H" && p.price > last.price || p.type === "L" && p.price < last.price) {
        out[out.length - 1] = p;
      }
    } else if (Math.abs(p.price - last.price) / Math.max(1e-9, last.price) * 100 >= minMovePct) {
      out.push(p);
    }
  }
  return out;
}
function analyzeMarketStructure(c, timeframe, pivots2, minMovePct) {
  const swings2 = filterStructuralSwings(pivots2, minMovePct);
  const labeledPoints = [];
  let prevH = null;
  let prevL = null;
  for (const s of swings2) {
    let role = s.type === "H" ? "HIGH" : "LOW";
    if (s.type === "H") {
      if (prevH) role = s.price > prevH.price ? "HH" : "LH";
      prevH = s;
    } else {
      if (prevL) role = s.price > prevL.price ? "HL" : "LL";
      prevL = s;
    }
    labeledPoints.push({
      role,
      index: s.index,
      time: s.time,
      price: s.price,
      confirmedAt: s.confirmedAt,
      timeframe
    });
  }
  const events = [];
  let trend = null;
  for (let sIdx = 2; sIdx < swings2.length; sIdx++) {
    const prevSame = swings2[sIdx - 2];
    const opp = swings2[sIdx - 1];
    const curr = swings2[sIdx];
    let breakIdx = -1;
    for (let k = opp.index + 1; k < c.length; k++) {
      if (prevSame.type === "H" && c[k].c > prevSame.price) {
        breakIdx = k;
        break;
      }
      if (prevSame.type === "L" && c[k].c < prevSame.price) {
        breakIdx = k;
        break;
      }
    }
    if (breakIdx < 0) continue;
    const dir = prevSame.type === "H" ? "BUY" : "SELL";
    const isReversal = trend !== null && trend !== dir;
    const kind = isReversal ? "MSS" : "BOS";
    let idmSwept = false;
    let idmPrice = null;
    let idmIndex = null;
    if (dir === "BUY") {
      for (let k = prevSame.index + 2; k < breakIdx; k++) {
        if (c[k].l < c[k - 1].l && c[k].c > c[k - 1].l) {
          idmSwept = true;
          idmPrice = c[k - 1].l;
          idmIndex = k - 1;
          break;
        }
      }
    } else {
      for (let k = prevSame.index + 2; k < breakIdx; k++) {
        if (c[k].h > c[k - 1].h && c[k].c < c[k - 1].h) {
          idmSwept = true;
          idmPrice = c[k - 1].h;
          idmIndex = k - 1;
          break;
        }
      }
    }
    if (curr.index >= opp.index) {
      events.push({
        kind,
        direction: dir,
        index: breakIdx,
        time: c[breakIdx].t ?? null,
        brokenPrice: prevSame.price,
        brokenIndex: prevSame.index,
        originIndex: opp.index,
        originPrice: opp.price,
        idmSwept,
        idmPrice,
        idmIndex
      });
    }
    trend = dir;
  }
  const lastShift = events.length ? events[events.length - 1] : null;
  return { swings: swings2, labeledPoints, events, latestBias: trend, lastShift };
}
function buildLevelLifecycle(c, atr, creationIndex, confirmIndex, price, initialKind, flippedLabel, touchAtr, breakBodyAtrMin) {
  const n = c.length;
  let lifecycle = "FRESH_UNTOUCHED";
  let currentRole = initialKind;
  let touchCount = 0;
  let firstTouch = null;
  let lastTouch = null;
  let breakTime = null;
  let breakIndex = null;
  let flipTime = null;
  let flipIndex = null;
  const retestHistory = [];
  let invalidationReason = null;
  for (let k = confirmIndex + 1; k < n; k++) {
    const tol = touchAtr * (atr[k] || atr[n - 1] || 1e-6);
    const bar = c[k];
    const barT = bar.t ?? null;
    if (currentRole === "RESISTANCE") {
      if (bar.c > price + tol * 0.35) {
        const bodyAtr = (bar.c - bar.o) / Math.max(1e-9, atr[k] || 1e-6);
        breakIndex = k;
        breakTime = barT;
        if (bodyAtr >= breakBodyAtrMin) {
          currentRole = flippedLabel;
          lifecycle = "FLIPPED_FRESH";
          flipIndex = k;
          flipTime = barT;
        } else {
          lifecycle = "INVALIDATED_BROKEN";
          invalidationReason = `Resistance closed through at bar ${k} without strong displacement (${bodyAtr.toFixed(2)} ATR).`;
          break;
        }
      } else if (bar.h >= price - tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.h, role: currentRole });
        lifecycle = "TESTED_UNFRESH";
      }
    } else if (currentRole === "SUPPORT") {
      if (bar.c < price - tol * 0.35) {
        const bodyAtr = (bar.o - bar.c) / Math.max(1e-9, atr[k] || 1e-6);
        breakIndex = k;
        breakTime = barT;
        if (bodyAtr >= breakBodyAtrMin) {
          currentRole = flippedLabel;
          lifecycle = "FLIPPED_FRESH";
          flipIndex = k;
          flipTime = barT;
        } else {
          lifecycle = "INVALIDATED_BROKEN";
          invalidationReason = `Support closed through at bar ${k} without strong displacement (${bodyAtr.toFixed(2)} ATR).`;
          break;
        }
      } else if (bar.l <= price + tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.l, role: currentRole });
        lifecycle = "TESTED_UNFRESH";
      }
    } else if (currentRole === "RBS") {
      if (bar.c < price - tol * 0.4) {
        lifecycle = "INVALIDATED_BROKEN";
        invalidationReason = `Flipped RBS broken downward at bar ${k}.`;
        break;
      } else if (bar.l <= price + tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.l, role: "RBS" });
        lifecycle = "TESTED_UNFRESH";
      }
    } else if (currentRole === "SBR") {
      if (bar.c > price + tol * 0.4) {
        lifecycle = "INVALIDATED_BROKEN";
        invalidationReason = `Flipped SBR broken upward at bar ${k}.`;
        break;
      } else if (bar.h >= price - tol) {
        touchCount++;
        if (!firstTouch) firstTouch = { index: k, time: barT };
        lastTouch = { index: k, time: barT };
        retestHistory.push({ index: k, time: barT, price: bar.h, role: "SBR" });
        lifecycle = "TESTED_UNFRESH";
      }
    }
  }
  return {
    creationIndex,
    creationTime: c[creationIndex]?.t ?? null,
    originalRole: initialKind,
    currentRole,
    lifecycle,
    touchCount,
    firstTouch,
    lastTouch,
    breakTime,
    breakIndex,
    flipTime,
    flipIndex,
    retestHistory,
    invalidationReason
  };
}
function detectMsnrAndOclLevels(c, atr, mkt) {
  const n = c.length;
  const out = [];
  const { touchAtr, breakBodyAtr } = mkt.calibration;
  for (let i = 3; i < n - 2; i++) {
    const near = c.slice(Math.max(0, i - 3), Math.min(n, i + 4));
    if (c[i].c < c[i].o && c[i + 1].c > c[i + 1].o && near.every((k) => k.c >= c[i].c)) {
      const confirmIdx = [i + 1, i + 2].find((k) => k < n && c[k].c > c[i].h);
      if (confirmIdx !== void 0) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, confirmIdx, price, "SUPPORT", "SBR", touchAtr, breakBodyAtr);
        if (history.lifecycle !== "INVALIDATED_BROKEN") {
          const isFlipped = history.currentRole === "SBR";
          const extreme = Math.min(...c.slice(Math.max(0, i - 1), confirmIdx + 1).map((k) => k.l));
          out.push({
            id: `LVL_${isFlipped ? "SBR" : "V"}_${i}`,
            kind: isFlipped ? "SBR" : "MSNR_V",
            direction: isFlipped ? "SELL" : "BUY",
            price,
            extreme,
            breakBodyAtr: history.breakIndex !== null ? Math.abs(c[history.breakIndex].c - c[history.breakIndex].o) / Math.max(1e-9, atr[history.breakIndex]) : null,
            history
          });
        }
      }
    }
    if (c[i].c > c[i].o && c[i + 1].c < c[i + 1].o && near.every((k) => k.c <= c[i].c)) {
      const confirmIdx = [i + 1, i + 2].find((k) => k < n && c[k].c < c[i].l);
      if (confirmIdx !== void 0) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, confirmIdx, price, "RESISTANCE", "RBS", touchAtr, breakBodyAtr);
        if (history.lifecycle !== "INVALIDATED_BROKEN") {
          const isFlipped = history.currentRole === "RBS";
          const extreme = Math.max(...c.slice(Math.max(0, i - 1), confirmIdx + 1).map((k) => k.h));
          out.push({
            id: `LVL_${isFlipped ? "RBS" : "A"}_${i}`,
            kind: isFlipped ? "RBS" : "MSNR_A",
            direction: isFlipped ? "BUY" : "SELL",
            price,
            extreme,
            breakBodyAtr: history.breakIndex !== null ? Math.abs(c[history.breakIndex].c - c[history.breakIndex].o) / Math.max(1e-9, atr[history.breakIndex]) : null,
            history
          });
        }
      }
    }
    if (c[i].c > c[i].o && c[i + 1].c > c[i + 1].o) {
      const body1 = (c[i].c - c[i].o) / Math.max(1e-9, atr[i]);
      const body2 = (c[i + 1].c - c[i + 1].o) / Math.max(1e-9, atr[i + 1]);
      if (body1 >= 0.4 && body2 >= 0.4) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, i + 1, price, "SUPPORT", "SBR", touchAtr, breakBodyAtr);
        if (history.lifecycle === "FRESH_UNTOUCHED" || history.lifecycle === "TESTED_UNFRESH") {
          out.push({
            id: `OCL_BULL_${i}`,
            kind: "OCL_RUN",
            direction: "BUY",
            price,
            extreme: Math.min(c[i].l, c[i + 1].l),
            breakBodyAtr: body1 + body2,
            history
          });
        }
      }
    } else if (c[i].c < c[i].o && c[i + 1].c < c[i + 1].o) {
      const body1 = (c[i].o - c[i].c) / Math.max(1e-9, atr[i]);
      const body2 = (c[i + 1].o - c[i + 1].c) / Math.max(1e-9, atr[i + 1]);
      if (body1 >= 0.4 && body2 >= 0.4) {
        const price = c[i].c;
        const history = buildLevelLifecycle(c, atr, i, i + 1, price, "RESISTANCE", "RBS", touchAtr, breakBodyAtr);
        if (history.lifecycle === "FRESH_UNTOUCHED" || history.lifecycle === "TESTED_UNFRESH") {
          out.push({
            id: `OCL_BEAR_${i}`,
            kind: "OCL_RUN",
            direction: "SELL",
            price,
            extreme: Math.max(c[i].h, c[i + 1].h),
            breakBodyAtr: body1 + body2,
            history
          });
        }
      }
    }
  }
  return out;
}
function detectLiquiditySweeps(c, pivots2, daily, atr, lookbackBars = 24) {
  const n = c.length;
  const lastA = atr[n - 1] || 1e-6;
  const lows = pivots2.filter((p) => p.type === "L");
  const highs = pivots2.filter((p) => p.type === "H");
  const pools = [];
  for (const l of lows) {
    const eq = lows.some((o) => o !== l && Math.abs(o.price - l.price) <= 0.1 * lastA);
    pools.push({ price: l.price, fromIndex: l.confirmedAt + 1, label: eq ? "EQL" : "SSL", side: "SSL" });
  }
  for (const h of highs) {
    const eq = highs.some((o) => o !== h && Math.abs(o.price - h.price) <= 0.1 * lastA);
    pools.push({ price: h.price, fromIndex: h.confirmedAt + 1, label: eq ? "EQH" : "BSL", side: "BSL" });
  }
  if (daily && daily.length >= 2 && c[0]?.t !== void 0) {
    const prevD = daily[daily.length - 1];
    const startT = (prevD.t ?? 0) + 86400;
    const fromIdx = c.findIndex((k) => (k.t ?? 0) >= startT);
    if (fromIdx >= 0) {
      pools.push({ price: prevD.l, fromIndex: fromIdx, label: "PDL", side: "SSL" });
      pools.push({ price: prevD.h, fromIndex: fromIdx, label: "PDH", side: "BSL" });
    }
  }
  const sweeps = [];
  const runawaySides = /* @__PURE__ */ new Set();
  for (const pool of pools) {
    let hit = -1;
    for (let k = Math.max(0, pool.fromIndex); k < n; k++) {
      if (pool.side === "SSL" ? c[k].l < pool.price : c[k].h > pool.price) {
        hit = k;
        break;
      }
    }
    if (hit < 0 || hit < n - lookbackBars) continue;
    let outside = 0;
    let back = -1;
    let extreme = pool.side === "SSL" ? c[hit].l : c[hit].h;
    for (let k = hit; k < n; k++) {
      extreme = pool.side === "SSL" ? Math.min(extreme, c[k].l) : Math.max(extreme, c[k].h);
      const closedInside = pool.side === "SSL" ? c[k].c >= pool.price : c[k].c <= pool.price;
      if (closedInside) {
        back = k;
        break;
      }
      if (++outside >= 2) break;
    }
    if (outside >= 2) {
      runawaySides.add(pool.side);
      continue;
    }
    if (back < 0) continue;
    const stillValid = c.slice(back + 1).every((k) => pool.side === "SSL" ? k.c >= extreme : k.c <= extreme);
    if (!stillValid) continue;
    sweeps.push({
      pool,
      sweepIndex: back,
      sweepTime: c[back].t ?? null,
      extreme,
      direction: pool.side === "SSL" ? "BUY" : "SELL",
      label: pool.label
    });
  }
  sweeps.sort((a, b) => b.sweepIndex - a.sweepIndex);
  return { sweeps, runawaySides };
}
function detectEngulfingOBs(c, atr) {
  const out = [];
  for (let i = 2; i < c.length; i++) {
    const prev = c[i - 1];
    const curr = c[i];
    const a = atr[i] || 1e-6;
    if (prev.c < prev.o && curr.c > curr.o && curr.c >= prev.h && curr.o <= prev.c + 0.05 * a) {
      const hasPriorSweep = c.slice(Math.max(0, i - 6), i - 1).some((k) => prev.l < k.l || curr.l < k.l);
      out.push({
        direction: "BUY",
        obCandleIndex: i - 1,
        engulfIndex: i,
        top: Math.max(prev.o, prev.c),
        bottom: prev.l,
        mid: (prev.o + prev.c) / 2,
        hasPriorSweep,
        definitionVariant: "PRECEDING_CANDLE_P125"
      });
    }
    if (prev.c > prev.o && curr.c < curr.o && curr.c <= prev.l && curr.o >= prev.c - 0.05 * a) {
      const hasPriorSweep = c.slice(Math.max(0, i - 6), i - 1).some((k) => prev.h > k.h || curr.h > k.h);
      out.push({
        direction: "SELL",
        obCandleIndex: i - 1,
        engulfIndex: i,
        top: prev.h,
        bottom: Math.min(prev.o, prev.c),
        mid: (prev.o + prev.c) / 2,
        hasPriorSweep,
        definitionVariant: "PRECEDING_CANDLE_P125"
      });
    }
  }
  return out;
}
function projectLineChartTrendlines(c, pivots2, atr, touchAtr, useLineChartClose = true) {
  const n = c.length;
  const now = n - 1;
  const lastAtr = atr[now] || 1e-6;
  const out = [];
  for (const type of ["L", "H"]) {
    const pts = pivots2.filter((p) => p.type === type).slice(-18);
    const sgn = type === "L" ? 1 : -1;
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) {
        const A2 = pts[a];
        const B2 = pts[b];
        if (B2.index - A2.index < 5) continue;
        const p1Price = useLineChartClose ? c[A2.index].c : A2.price;
        const p2Price = useLineChartClose ? c[B2.index].c : B2.price;
        if (type === "L" && p2Price <= p1Price) continue;
        if (type === "H" && p2Price >= p1Price) continue;
        if (Math.abs(p2Price - p1Price) < 0.4 * lastAtr) continue;
        const slope = (p2Price - p1Price) / (B2.index - A2.index);
        const priceAt = (idx) => p1Price + slope * (idx - A2.index);
        let pure = true;
        for (let k = A2.index + 1; k < B2.index; k++) {
          const val = useLineChartClose ? c[k].c : type === "L" ? c[k].l : c[k].h;
          if (sgn * (val - priceAt(k)) < -0.1 * (atr[k] || lastAtr)) {
            pure = false;
            break;
          }
        }
        if (!pure) continue;
        const touches = [
          { index: A2.index, time: A2.time, price: p1Price },
          { index: B2.index, time: B2.time, price: p2Price }
        ];
        let brokenAt = null;
        let lastTouch = B2.index;
        for (let k = B2.index + 1; k < n; k++) {
          const barAtr = atr[k] || lastAtr;
          const proj = priceAt(k);
          const closeDist = sgn * (c[k].c - proj);
          if (closeDist < -0.25 * barAtr) {
            if (brokenAt === null) brokenAt = k;
            break;
          }
          const testVal = useLineChartClose ? c[k].c : type === "L" ? c[k].l : c[k].h;
          if (Math.abs(testVal - proj) <= touchAtr * barAtr && k - lastTouch >= 3) {
            touches.push({ index: k, time: c[k].t ?? null, price: testVal });
            lastTouch = k;
          }
        }
        const score = touches.length * 4 - (now - B2.index) * 0.05 - (brokenAt !== null ? 10 : 0);
        out.push({
          side: type === "L" ? "SUPPORT_LINE" : "RESISTANCE_LINE",
          p1: { index: A2.index, time: A2.time, price: p1Price },
          p2: { index: B2.index, time: B2.time, price: p2Price },
          slope,
          touches,
          brokenAt,
          priceAt,
          score
        });
      }
    }
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, 10);
}

// src/engine/registry.ts
var STRATEGY_CATALOG = {
  STRAT_APA_BREAKOUT: {
    id: "STRAT_APA_BREAKOUT",
    name: "APA Structural Breakout & Pullback",
    shortName: "APA Breakout",
    pages: [4, 36, 37],
    primaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: ["APA_BUY", "APA_SELL"],
    requiredLabels: ["LOW", "HIGH", "HL", "HH", "LH", "LL", "KEY", "PO1", "CONFIRMATION"],
    confirmedRules: [
      "Structural timeframe is 4H; execution visualization timeframe is 15M without extra mandatory 15M entry patterns.",
      "Bullish structure: LOW -> HIGH -> HL -> HH (HL > LOW and HH > HIGH).",
      "Bearish structure: HIGH -> LOW -> LH -> LL (LH < HIGH and LL < LOW).",
      "Diagonal KEY trendline connects LOW -> HL (BUY) or HIGH -> LH (SELL) and extends forward by bar index.",
      "Horizontal PO1 originates from previous opposing structural pivot (HIGH for BUY, LOW for SELL).",
      "Confirmation requires a completed 4H candle closing beyond PO1; wicks and unfinished candles never count."
    ],
    rules: [
      { id: "apa-structure", kind: "CONFIRMED", text: "Bullish LOW->HIGH->HL->HH and Bearish HIGH->LOW->LH->LL on 4H." },
      { id: "apa-key", kind: "CONFIRMED", text: "KEY trendline connects LOW->HL (BUY) or HIGH->LH (SELL), projected via bar index." },
      { id: "apa-po1", kind: "CONFIRMED", text: "PO1 is horizontal at the opposing structural pivot (HIGH for BUY, LOW for SELL)." },
      { id: "apa-close", kind: "CONFIRMED", text: "Completed 4H close beyond PO1 required; wicks do not count." },
      { id: "apa-pivot", kind: "ENGINEERING_ASSUMPTION", text: "Causal 5-bar left/right pivot and instrument-calibrated minimum swing threshold (0.20% FX baseline)." },
      { id: "apa-anchor", kind: "UNRESOLVED", text: "Wick vs close anchoring for APA structural swings." },
      { id: "apa-key-break", kind: "UNRESOLVED", text: "Whether a KEY break invalidates the setup." },
      { id: "apa-sl-tp", kind: "UNRESOLVED", text: "Exact SL and TP rules for APA. Manual input required." }
    ],
    planningMode: "MANUAL_REQUIRED"
  },
  STRAT_TRENDLINE_123: {
    id: "STRAT_TRENDLINE_123",
    name: "Trendline 1-2-3",
    shortName: "Trendline 1-2-3",
    pages: [28, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 61, 63, 107, 120, 131, 132, 133, 134, 135, 136],
    primaryTimeframe: "H1",
    secondaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: [
      "TL123_BEAR_KEY_1",
      "TL123_BEAR_KEY_2",
      "TL123_BEAR_KEY_3",
      "TL123_BEAR_KEY_4",
      "TL123_BEAR_KEY_5",
      "TL123_BEAR_KEY_6",
      "TL123_BULL_KEY_1",
      "TL123_BULL_KEY_2",
      "TL123_BULL_KEY_3",
      "TL123_BULL_KEY_4",
      "TL123_BULL_KEY_5",
      "TL123_BULL_KEY_6",
      "TL123_POINT_C_CONFIRM",
      "TL123_HTF_OCL_RBS_SBR"
    ],
    requiredLabels: ["1", "2", "3", "C", "TL KEY", "OCL", "RBS", "SBR", "CONFIRMATION"],
    confirmedRules: [
      "Mark anchors Point 1 and Point 2 on line-chart close/open vertices where specified by source.",
      "Extend trendline forward via bar-index projection and monitor third interaction (Point 3 / ENTRY 3).",
      "Preserve 6 bearish and 6 bullish schematic keys plus optional Point C confirmation close (pp. 134-135).",
      "HTF storyline variant checks confluence with OCL, RBS or SBR and optional secondary SL trendline (p. 61)."
    ],
    rules: [
      { id: "tl-anchors", kind: "CONFIRMED", text: "Two structural points (1 and 2) on line chart define the projected trendline; monitor Point 3.", pages: [45, 57] },
      { id: "tl-variants", kind: "CONFIRMED", text: "6 Bearish keys (pp. 46-51) and 6 Bullish keys (pp. 52-57) plus Point C close (pp. 134-135).", pages: [46, 57, 134, 135] },
      { id: "tl-tolerance", kind: "UNRESOLVED", text: "Exact third-touch tolerance distance." },
      { id: "tl-pointc", kind: "UNRESOLVED", text: "Whether Point C confirmation close is mandatory for each variant." },
      { id: "tl-bounce", kind: "UNRESOLVED", text: "Whether immediate bounce or close confirmation is required after touch 3." },
      { id: "tl-sl", kind: "UNRESOLVED", text: "Exact SL/TP placement (secondary trendline on p. 61 is variant-specific). Manual input required unless secondary line exists." }
    ],
    planningMode: "MANUAL_REQUIRED"
  },
  STRAT_H4_2H_DECISION: {
    id: "STRAT_H4_2H_DECISION",
    name: "H4 + 2H Decision Level",
    shortName: "H4 + 2H Decision",
    pages: [17, 20, 23, 24, 25, 26, 27, 32, 33, 118, 130],
    primaryTimeframe: "H4",
    secondaryTimeframe: "H2",
    executionTimeframe: "M15",
    variants: ["H4_2H_BUY", "H4_2H_SELL"],
    requiredLabels: ["HTF SNR", "H4 BREAKOUT", "2H GAP", "RBS", "SBR", "OCL", "RETEST", "CONFIRMATION"],
    confirmedRules: [
      "Identify HTF SnR level and qualifying H4 engulfing breakout movement.",
      "Locate the associated 2H open-close body gap (Decision Level) left by the H4 breakout.",
      "Track full gap lifecycle: Gap identified -> touched -> penetrated -> broken -> flipped (RBS/SBR) -> retested.",
      "Refine entry inside the flipped 2H gap to its OCL; trade the retest, never the initial break (p. 23)."
    ],
    rules: [
      { id: "h42h-steps", kind: "CONFIRMED", text: "4 steps (p. 25): H4 breakout at SnR -> 2H gap -> gap broken & flipped (RBS/SBR) -> OCL retest entry.", pages: [23, 25] },
      { id: "h42h-retest", kind: "CONFIRMED", text: "Trade the retest, never the initial break (p. 23).", pages: [23] },
      { id: "h42h-break", kind: "UNRESOLVED", text: "Exact requirement for breaking the 2H gap (wick penetration is not auto-treated as a confirmed flip)." },
      { id: "h42h-sl-tp", kind: "UNRESOLVED", text: "Verified SL/TP levels beyond gap extreme are not specified. Manual input required." }
    ],
    planningMode: "MANUAL_REQUIRED"
  },
  STRAT_LONDON_KILLZONE: {
    id: "STRAT_LONDON_KILLZONE",
    name: "London Killzone",
    shortName: "London Killzone",
    pages: [64, 65, 68, 86, 87, 105],
    primaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: ["LKZ_BUY", "LKZ_SELL"],
    requiredLabels: ["ASIA HIGH", "ASIA LOW", "4H KEY LEVEL", "LIQUIDITY SWEEP", "15M TAP", "BLACK ENTRY LINE", "CONFIRMATION"],
    confirmedRules: [
      "Session window is 08:00-10:00 Europe/London using DST-aware timezone conversion.",
      "Identify Asian Session High/Low liquidity and 4H Key Level (OB / Rejection Block).",
      "Monitor for Turtle Soup sweep of Asian liquidity into the 4H Key Level.",
      "Require 15M tap candle and 15M line-chart close break confirmation inside the London window.",
      "5-10 pip risk note applies strictly to calibrated Forex pairs only \u2014 never to Gold, Crypto, or Indices."
    ],
    rules: [
      { id: "lkz-window", kind: "CONFIRMED", text: "London Killzone window 08:00-10:00 Europe/London with DST awareness.", pages: [65, 86] },
      { id: "lkz-sweep", kind: "CONFIRMED", text: "Turtle soup sweep of Asian High/Low into 4H key level + 15M line-chart break.", pages: [65, 68, 86, 87] },
      { id: "lkz-blackline", kind: "UNRESOLVED", text: "Exact anchor of the Black Entry Line remains unresolved in the source." },
      { id: "lkz-risk", kind: "UNRESOLVED", text: "5-10 pip risk note (pp. 68, 105) is FX-only and exact anchor/TP rules are unresolved. Manual input required." }
    ],
    planningMode: "MANUAL_REQUIRED"
  },
  STRAT_CRT_MODEL: {
    id: "STRAT_CRT_MODEL",
    name: "Candle Range Theory (CRT)",
    shortName: "CRT Model",
    pages: [66, 67, 88, 89, 90, 91, 92, 93, 94, 95, 96, 114, 148, 149, 150, 151],
    primaryTimeframe: "H4",
    secondaryTimeframe: "H1",
    executionTimeframe: "M30",
    variants: ["CRT_4H_30M_BUY", "CRT_4H_30M_SELL", "CRT_NY_1H_15M_BUY", "CRT_NY_1H_15M_SELL"],
    requiredLabels: ["CRT H", "CRT L", "REFERENCE CANDLE", "BREAKOUT", "OB", "KEY LEVEL", "RETEST", "SL", "TP1", "TP MAX"],
    confirmedRules: [
      "CRT_4H_30M: Mark 4H reference candle CRT H and CRT L at MSNR zone, watch for sweep and close back inside, refine entry on 30M.",
      "CRT_NY_1H_15M: 13:00 range candle -> 14:00 direction/breakout -> 15:00 tap (or ~20:00 news-delayed tap on US30) -> 15M OB/SBR/RBS/QM inside 13:00 range.",
      "Separate 4H-30M and NY 1H-15M pipelines \u2014 never merge them into one generic detector."
    ],
    rules: [
      { id: "crt-4h30m", kind: "CONFIRMED", text: "4H CRT H/L range at MSNR zone with sweep-and-reclaim and 30M entry refinement (pp. 66-67, 88-90, 148-151)." },
      { id: "crt-ny", kind: "CONFIRMED", text: "Time-boxed 13:00 range, 14:00 direction, 15:00 tap, 15M OB/SBR/RBS/QM (pp. 92-95)." },
      { id: "crt-tz-conflict", kind: "UNRESOLVED", text: "Page 93 timezone conflict: 9 AM New York, 13:00 candle and 2 PM Nigeria do not agree. Configurable timezone assumption." },
      { id: "crt-p91", kind: "UNRESOLVED", text: "Page 91 lower picture and caption are missing/unrendered in source PDF." },
      { id: "crt-ob-sl", kind: "UNRESOLVED", text: "Exact LTF order block selection and TP1/TP MAX multipliers beyond CRT range bounds (pp. 150-151 schematic only)." }
    ],
    planningMode: "PARTIAL_RANGE_TEMPLATE"
  },
  STRAT_FIBO_STORYLINE: {
    id: "STRAT_FIBO_STORYLINE",
    name: "Fibo Storyline",
    shortName: "Fibo Storyline",
    pages: [63, 74, 75, 76, 78, 79, 80, 81, 82, 83, 84, 85, 141],
    primaryTimeframe: "H4",
    executionTimeframe: "M15",
    variants: ["FIBO_STEM_LEAVES_BUY", "FIBO_STEM_LEAVES_SELL", "FIBO_TIES_NECK_BUY", "FIBO_TIES_NECK_SELL"],
    requiredLabels: ["SWING ORIGIN", "SWING DEST", "BOS", "KEY REVERSAL", "ENTRY ORDER 1", "SHIFT LTF", "ENTRY ORDER 2"],
    confirmedRules: [
      "Uses exact 14-ratio Custom MSNR Fibonacci preset from Page 85: [0, 0.109, 0.127, 0.145, 0.214, 0.232, 0.25, 0.618, 0.636, 0.654, 0.786, 0.804, 0.822, 1].",
      "Method 1 (Stem & Leaves): anchor structural swing cutting across BOS, identify KEY REVERSAL + MSNR/OCL confluence for Order 1.",
      "Method 2 (Ties-Neck): anchor Wick High/Low vs Meat (body) Low/High extremes.",
      "Compounding Order 2 requires Order 1 BOS + LTF Shift (pp. 83-84), displayed as planning info only."
    ],
    rules: [
      { id: "fib-preset", kind: "CONFIRMED", text: "Exact 14-ratio MSNR Fib preset from pp. 75 & 85.", pages: [75, 85] },
      { id: "fib-methods", kind: "CONFIRMED", text: "Method 1 Stem & Leaves (pp. 78-80) and Method 2 Ties-Neck (pp. 80-82) + Order 2 compounding after LTF shift (pp. 83-84)." },
      { id: "fib-key-ratio", kind: "UNRESOLVED", text: "Exact primary KEY reversal ratio selection when multiple Fib bands overlap MSNR/OCL levels." },
      { id: "fib-circle", kind: "UNRESOLVED", text: "Fibo Circle & 45-degree tool (pp. 77, 140-147, 152) are discretionary visual aids only, never mechanical triggers." }
    ],
    planningMode: "MANUAL_REQUIRED"
  },
  SYNTH_H1_M1M5_MASTER: {
    id: "SYNTH_H1_M1M5_MASTER",
    name: "Master Multi-Confluence",
    shortName: "Master Confluence",
    isSynthesis: true,
    pages: [69, 70, 97, 98, 99, 100, 101, 102, 103, 104],
    primaryTimeframe: "H1",
    secondaryTimeframe: "M15",
    executionTimeframe: "M5",
    variants: ["MASTER_BUY", "MASTER_SELL"],
    requiredLabels: ["H1 POI", "LIQUIDITY SWEEP", "IDM", "MSS", "1-2-3 TL KEY", "KEY OCL", "KEY SBR", "M5 ENTRY", "CONFIRMATION"],
    confirmedRules: [
      "Dependent synthesis model combining H1 POI, session/QT 90-minute band, liquidity sweep, IDM sweep, LTF MSS, 1-2-3 Trendline Key (3rd touch), and Key OCL (Buy) / Key SBR (Sell).",
      "Evaluates every component independently (PASS / PENDING / FAIL / UNCLEAR); never marks CONFIRMED if mandatory components are missing."
    ],
    rules: [
      { id: "master-stack", kind: "CONFIRMED", text: "Stacked confluence across H1 POI, M15/M5 shift, IDM sweep, 1-2-3 trendline, and OCL/SBR (pp. 97-104)." },
      { id: "master-qt-tz", kind: "UNRESOLVED", text: "Quarterly Theory 90-minute clock timezone (pp. 69-70) is not reliably stated in the notes." },
      { id: "master-sl-tp", kind: "UNRESOLVED", text: "Exact SL/TP sizing across multi-timeframe stacked confluence requires manual input unless derived from sub-structure." }
    ],
    planningMode: "CONFLUENCE_DEPENDENT"
  }
};
var FIBONACCI_SETS = {
  standard_retracement: {
    id: "standard_retracement",
    unit: "percent",
    ratios: [23.6, 38.2, 50, 61.8, 78.6],
    pages: [59, 74, 145],
    legibility: "clear"
  },
  standard_extension: {
    id: "standard_extension",
    unit: "percent",
    ratios: [138.2, 161.8, 261.8],
    pages: [62, 74, 145],
    legibility: "clear"
  },
  msnr_custom: {
    id: "msnr_custom",
    unit: "ratio",
    ratios: [0, 0.109, 0.127, 0.145, 0.214, 0.232, 0.25, 0.618, 0.636, 0.654, 0.786, 0.804, 0.822, 1],
    pages: [63, 75, 85, 141],
    legibility: "clear on 75 and 85"
  },
  fibo_circle_p77: {
    id: "fibo_circle_p77",
    unit: "ratio",
    ratios: [1.893, 2],
    pages: [77],
    legibility: "clear"
  },
  circle_multipliers: {
    id: "circle_multipliers",
    unit: "ratio",
    ratios: [4.62, 5.236],
    pages: [145, 146],
    legibility: "taken from page 145 text; panel blurry"
  },
  preset_a_p145: {
    id: "preset_a_p145",
    unit: "ratio",
    ratios: [0, 1.4369, -0.4369, 1, -0.213, 2.5369, -0.239, 1.5369, 2.6369, -0.2536],
    pages: [145],
    legibility: "LOW: blurry digits, verify before use"
  },
  preset_b_p145: {
    id: "preset_b_p145",
    unit: "ratio",
    ratios: [0.618, -0.27, 0.636, 0.786, -0.5, -1, -2, 0.864, 0.654, 0.5, 0.88],
    pages: [145],
    legibility: "LOW: blurry digits, verify before use"
  }
};
var QUARTERLY_CLOCK = {
  pages: [69, 70],
  timezone: "reference timezone of the notes, not reliably stated",
  asia: ["12:00-1:30 AM", "1:30-3:00 AM", "3:00-4:30 AM", "4:30-6:00 AM"],
  london: ["6:00-7:30 AM", "7:30-9:00 AM", "9:00-10:30 AM", "10:30 AM-12:00 PM"],
  new_york_am: ["12:00-1:30 PM", "1:30-3:00 PM", "3:00-4:30 PM", "4:30-6:00 PM"],
  new_york_pm: ["6:00-7:00 PM", "7:30-9:00 PM", "9:00-10:30 PM", "10:30 PM-12:00 AM"]
};
var SOURCE_CONFLICTS = [
  { pages: [93], issue: "9 AM New York, 13:00 candle and 2 PM Nigeria do not agree" },
  { pages: [34, 125], issue: "Engulfing OB: page 34 uses the engulfing structure; page 125 marks only the smaller candle before it" },
  { pages: [31, 32, 120], issue: "QM entry: on neckline break (31-32) versus on retest after the break (120)" },
  { pages: [152], issue: "Text says drag low to high; chart label says high to low" },
  { pages: [5, 108], issue: "Bullish candle diagram is also labelled Bearish Candle" }
];
var CHART_REFERENCES = [
  {
    ref_id: "REF_P05_P06_P07_P108_LINE_CHART_FILTER",
    pages: [5, 6, 7, 108],
    strategy_id: "CORE_PRIMITIVE_LINE_CHART",
    variant: "OHLC_TO_CLOSE_OPEN_LINE_CHART",
    direction: "NEUTRAL",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["OPEN", "HIGH", "LOW", "CLOSE"],
    rule: "Strip upper and lower candlestick wicks to isolate Open/Close body vertices."
  },
  {
    ref_id: "REF_P08_P09_PRICE_REJECTION",
    pages: [8, 9],
    strategy_id: "CORE_PRIMITIVE_REJECTION",
    variant: "ENGULFING_AND_PINBAR_REJECTION",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["RESISTANCE", "SUPPORT", "BEARISH ENGULFING", "PIN BAR", "BULLISH ENGULFING"],
    rule: "Marks repeated Line Chart rejection levels where engulfing or pin-bar rejection occurred."
  },
  {
    ref_id: "REF_P10_MSNR_A",
    pages: [10],
    strategy_id: "CORE_PRIMITIVE_MSNR",
    variant: "MSNR_A_RESISTANCE",
    direction: "SELL",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["SNR (RESISTANCE)", "A", "BULLISH CANDLE CLOSE"],
    rule: "Bullish candle[0] Close -> Bearish candle[1] Open."
  },
  {
    ref_id: "REF_P11_MSNR_V",
    pages: [11],
    strategy_id: "CORE_PRIMITIVE_MSNR",
    variant: "MSNR_V_SUPPORT",
    direction: "BUY",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["SNR (SUPPORT)", "V", "BEARISH CANDLE CLOSE"],
    rule: "Bearish candle[0] Close -> Bullish candle[1] Open."
  },
  {
    ref_id: "REF_P12_P109_P114_P117_RBS_SBR",
    pages: [12, 21, 22, 109, 114, 115, 116, 117],
    strategy_id: "CORE_PRIMITIVE_FLIP",
    variant: "RBS_AND_SBR",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["RBS (Resistance Becomes Support)", "SBR (Support Becomes Resistance)"],
    rule: "Resistance broken upward and retested from above (RBS) or Support broken downward and retested from below (SBR)."
  },
  {
    ref_id: "REF_P13_P30_P31_P119_P121_P127_QM_QML",
    pages: [13, 30, 31, 32, 33, 119, 121, 127],
    strategy_id: "CORE_PRIMITIVE_QM",
    variant: "BEARISH_AND_BULLISH_QML",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["Bearish QM", "Bullish QM", "QML", "Entry", "Retest Zone"],
    rule: "Neckline pivot between Left Shoulder and Higher/Lower Head; entry on retest after neckline break."
  },
  {
    ref_id: "REF_P14_P15_P110_P113_CLASSIC_AV",
    pages: [14, 15, 110, 111, 112, 113],
    strategy_id: "CORE_PRIMITIVE_MSNR",
    variant: "CLASSIC_A_AND_CLASSIC_V",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["CLASSIC A", "RESISTANCE", "CLASSIC V", "SUPPORT", "LIQUIDITY SWEEP", "OB"],
    rule: "Highest/lowest extreme of entire swing + LTF OB + Liquidity Sweep."
  },
  {
    ref_id: "REF_P118_OCL_SAME_DIR_RUN",
    pages: [118],
    strategy_id: "CORE_PRIMITIVE_OCL",
    variant: "OCL_RUN_CONSECUTIVE_CANDLES",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["OCL [Open Close Candle] Bullish", "OCL [Open Close Candle] Bearish"],
    rule: "Shared Close/Open boundary between candle 1 and candle 2 of a consecutive same-direction candle run."
  },
  {
    ref_id: "REF_P17_P20_P23_P27_P32_P33_P130_H4_2H_DECISION",
    pages: [17, 18, 19, 20, 23, 24, 25, 26, 27, 32, 33, 130],
    strategy_id: "STRAT_H4_2H_DECISION",
    variant: "H4_2H_DECISION_LEVEL_BUY_AND_SELL",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["HTF SNR", "H4 Breakout (Engulfing)", "2H Gap (Decision Level)", "RBS", "SBR", "OCL (Sniper Entry)", "OB LTF"],
    rule: "Empty body gap left on 2H by H4 engulfing breakout at HTF SnR -> polarity flip -> refined OCL retest."
  },
  {
    ref_id: "REF_P34_P35_P125_P146_ENGULFING_OB",
    pages: [34, 35, 125, 146],
    strategy_id: "CORE_PRIMITIVE_OB",
    variant: "EF_OB_AND_STRONG_OB",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["SWEEP", "STRONG OB", "ENGULFING OB", "FVG", "Without inducement"],
    rule: "Smaller final opposing candle immediately preceding engulfing candle after liquidity sweep (conflict pp. 34 vs 125 flagged)."
  },
  {
    ref_id: "REF_P36_P44_P122_P124_P127_P130_SMC_IDM",
    pages: [36, 38, 39, 40, 41, 42, 43, 44, 122, 123, 124, 127, 128, 129, 130],
    strategy_id: "CORE_PRIMITIVE_SMC",
    variant: "BOS_CHOCH_WITH_IDM_AND_POI_1_VS_2",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["HH", "HL", "LH", "LL", "BOS", "CHOCH", "MSS", "IDM", "X", "POI 1 (Without Inducement)", "POI 2 (With Inducement)", "KEY / POI"],
    rule: "Valid pullback IDM/X must be swept before BOS or QM neckline break is trusted; POI 2 sits behind swept IDM."
  },
  {
    ref_id: "REF_P138_P139_MSS_CONFLUENCE_STACK",
    pages: [138, 139],
    strategy_id: "CORE_PRIMITIVE_SMC",
    variant: "MSS_KEY_LEVEL_STACK",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["MSS Circled Swings", "Grey Revisit Box", "KEY LEVEL (Red Double-Line)", "Internal Cluster (Triple-Line)", "Outer Targets (Black Lines)"],
    rule: "Grey revisit zone between MSS reference low and high with internal reaction level."
  },
  {
    ref_id: "REF_P45_P57_P107_P120_P131_P135_TRENDLINE_123",
    pages: [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 107, 120, 131, 132, 133, 134, 135],
    strategy_id: "STRAT_TRENDLINE_123",
    variant: "ALL_6_BEARISH_AND_6_BULLISH_123_VARIANTS_PLUS_POINT_C",
    direction: "BOTH",
    chart_mode: "LINE_CHART_AND_CANDLESTICK",
    labels_to_draw: ["1", "2", "3", "ENTRY 3", "C (Optional Confirmation Close, pp. 134-135)"],
    rule: "Point 1 & Point 2 on line chart projected forward; trigger at Point 3 or Point C close."
  },
  {
    ref_id: "REF_P28_P58_P61_P63_TL_WITH_OCL_RBS_SBR",
    pages: [28, 58, 59, 61, 62, 63],
    strategy_id: "STRAT_TRENDLINE_123",
    variant: "HTF_STORYLINE_PLUS_1H_OCL_RBS_SBR_TL",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["Daily OCL", "H4 Breakout", "1H RBS / SBR", "Trendline Confirmation", "Second Trendline (SL Reference)", "OCL Sniper Entry"],
    rule: "Confluence between 1-2-3 trendline 3rd touch and OCL/RBS/SBR plus optional secondary SL trendline."
  },
  {
    ref_id: "REF_P66_P67_P88_P90_P148_P151_CRT_4H_30M",
    pages: [66, 67, 88, 89, 90, 148, 150, 151],
    strategy_id: "STRAT_CRT_MODEL",
    variant: "CRT_4H_30M_AND_CRT_FIB_STACK",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["CRT H", "CRT L", "KEY LEVEL (Red Double-Line)", "SL", "TP 1", "TP MAX", "(Entry)", "High / Low"],
    rule: "4H CRT H/L range with LTF sweep and close back inside, KEY LEVEL inside range, SL beyond range extreme."
  },
  {
    ref_id: "REF_P69_P73_QT_XAMD",
    pages: [69, 71, 72, 73],
    strategy_id: "CORE_PRIMITIVE_QT",
    variant: "Q1_Q4_AND_XAMD_CYCLES",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["X (Origin)", "A (Accumulation)", "M (Manipulation Convergence)", "D (Distribution)", "LOW Q1", "PDH", "KEY"],
    rule: "Entry convergence occurs inside Phase M sweep aligned with PDH / KEY level."
  },
  {
    ref_id: "REF_P75_P76_P79_P84_FIBO_STORYLINE",
    pages: [75, 76, 79, 80, 81, 82, 83, 84],
    strategy_id: "STRAT_FIBO_STORYLINE",
    variant: "STEM_LEAVES_AND_TIES_NECK_COMPOUNDING",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["SWING HIGH", "SWING LOW", "WICK HIGH / WICK LOW", "MEAT LOW / MEAT HIGH", "KEY REVERSAL", "ENTRY ORDER 1", "SHIFT LTF", "ENTRY ORDER 2"],
    rule: "Custom 14-ratio MSNR Fib anchored on structural swing (Method 1 BOS cut or Method 2 Ties-Neck) + Order 2 after BOS & LTF shift."
  },
  {
    ref_id: "REF_P77_P140_P144_P147_P152_DISCRETIONARY_45_TOOLS",
    pages: [77, 140, 141, 142, 143, 144, 147, 152],
    strategy_id: "DISCRETIONARY_VISUAL_OVERLAY",
    variant: "FIBO_CIRCLE_45_DEG_AND_TS_TOOL",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["LOW CONSO", "HIGH CONSO", "SMT", "KEY LEVEL (KL)", "Ts", "45 Degree Drag"],
    rule: "Explicitly marked in PDF pp. 140 & 152 as supplementary discretionary visual aids, NOT mechanical triggers."
  },
  {
    ref_id: "REF_P65_P68_P86_P87_LONDON_KILLZONE",
    pages: [65, 68, 86, 87],
    strategy_id: "STRAT_LONDON_KILLZONE",
    variant: "LKZ_BUY_P86_AND_LKZ_SELL_P87",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["4H Key Level", "Asia Range High/Low", "Turtle Soup (ts)", "15m Entry Candle", "Black Entry Line", "Line Chart Break Confirmation"],
    rule: "Sweep of Asia High/Low into 4H Key Level + 15M Line Chart Close break inside 08:00-10:00 London Killzone."
  },
  {
    ref_id: "REF_P92_P94_P95_NY_CRT_1300_1500",
    pages: [92, 94, 95],
    strategy_id: "STRAT_CRT_MODEL",
    variant: "CRT_NY_1H_15M_XAUUSD_BTCUSD_US30",
    direction: "BOTH",
    chart_mode: "CANDLESTICK",
    labels_to_draw: ["13:00 Range High/Low", "14:00 Breakout Close", "15M OB / SNR inside 13:00 Range", "15:00 Tap (or 20:00 News-Delayed Tap on US30)"],
    rule: "13:00 1H CRT Range -> 14:00 Breakout -> 15:00 Tap into 15M OB/SBR/RBS/QM (timezone conflict p.93 flagged)."
  },
  {
    ref_id: "REF_P97_P104_MASTER_CONFLUENCE_BUY_AND_SELL",
    pages: [97, 98, 99, 100, 101, 102, 103, 104],
    strategy_id: "SYNTH_H1_M1M5_MASTER",
    variant: "MASTER_BUY_P97_P100_AND_MASTER_SELL_P101_P104",
    direction: "BOTH",
    chart_mode: "CANDLESTICK_AND_LINE",
    labels_to_draw: ["H1 POI", "M15 Shift (p. 101)", "QT 90-Minute Cycle Bands", "INDUCEMENT (IDM)", "M5 Shift", "M5 Trendline Key (1-2-3)", "Key OCL (Buy, p. 100)", "Key SBR (Sell, p. 102-104)", "M5 Entry"],
    rule: "Multi-timeframe synthesis combining H1 POI, QT 90m bands, IDM, M5 shift, 1-2-3 TL Key, and Key OCL/SBR."
  }
];
var ALCHEMIST_GROUND_TRUTH_REGISTRY = {
  registry_id: "ALCHEMIST_COMPLETE_GROUND_TRUTH_P1_TO_P154",
  schema_version: "2.0.0",
  audit_status: "VERIFIED_ZERO_SYNTAX_OR_PAGE_ERRORS",
  source: {
    file: "Alchemist_MSNR_Guide_reconstructed.pdf",
    total_pages: 154
  },
  excluded_non_chart_pages: [
    1,
    2,
    3,
    4,
    16,
    29,
    37,
    60,
    64,
    70,
    74,
    78,
    85,
    93,
    96,
    105,
    106,
    126,
    136,
    137,
    145,
    153,
    154
  ],
  missing_unrendered_pages: [91, 149],
  missing_detail: [
    { page: 91, extent: "partial: lower picture and caption" },
    { page: 149, extent: "crt draw instruction & first-candle fib text reference" }
  ],
  transcription_scope: "Summaries and legible labels; fine print inside chart images is not fully transcribed",
  quarterly_clock: QUARTERLY_CLOCK,
  fibonacci_sets: FIBONACCI_SETS,
  source_conflicts: SOURCE_CONFLICTS,
  sections: [
    { id: "front", title: "Cover and contents", pages: [1, 2] },
    { id: "1", title: "Introduction and philosophy", pages: [3, 4] },
    { id: "2", title: "Candlesticks, OHLC, line charts", pages: [5, 6, 7] },
    { id: "3", title: "Anatomy of price rejection", pages: [8, 9] },
    { id: "4", title: "MSNR support and resistance", pages: [10, 11, 12, 13, 14, 15, 16] },
    { id: "5", title: "SnR levels, gaps, OCL", pages: [17, 18, 19, 20] },
    { id: "6", title: "RBS and SBR", pages: [21, 22, 23] },
    { id: "7", title: "HTF gap SNR, H4+2H model", pages: [24, 25, 26, 27] },
    { id: "8", title: "Classical SNR and SnR types", pages: [28, 29] },
    { id: "9", title: "Quasimodo QM/QML", pages: [30, 31, 32, 33] },
    { id: "10", title: "Engulfing order blocks", pages: [34, 35] },
    { id: "11", title: "Market structure", pages: [36, 37] },
    { id: "12", title: "Liquidity inducement", pages: [38, 39, 40, 41, 42] },
    { id: "13", title: "Structure plus inducement", pages: [43, 44] },
    { id: "14", title: "Trendline 1-2-3 keys", pages: [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57] },
    { id: "15", title: "Storyline / directional bias", pages: [58, 59, 60] },
    { id: "16", title: "Trendline entry illustrations", pages: [61, 62, 63] },
    { id: "17", title: "ICT sessions", pages: [64, 65, 66, 67, 68] },
    { id: "18", title: "Quarterly Theory", pages: [69, 70, 71, 72, 73] },
    { id: "19", title: "MSNR Fibonacci", pages: [74, 75, 76] },
    { id: "20", title: "Fibo Circle and Fibo Story Line", pages: [77, 78, 79, 80, 81, 82, 83, 84, 85] },
    { id: "21", title: "Time-frame entry correlation", pages: [86, 87] },
    { id: "22", title: "Single-move MSNR entry model", pages: [88, 89] },
    { id: "23", title: "Candle Range Theory", pages: [90, 91, 92] },
    { id: "24", title: "Backtested MSNR+CRT model", pages: [93, 94, 95, 96] },
    { id: "25", title: "Full worked setups", pages: [97, 98, 99, 100, 101, 102, 103, 104] },
    { id: "26-27", title: "Trading rules, conclusion, references", pages: [105] },
    { id: "supp", title: "Supplementary volume cover", pages: [106, 107] },
    { id: "28.1", title: "Candle anatomy, basic S/R", pages: [108, 109] },
    { id: "28.2", title: "Classic A and V", pages: [110, 111, 112, 113] },
    { id: "28.3", title: "RBS and SBR pair", pages: [114, 115, 116, 117] },
    { id: "28.4", title: "OCL", pages: [118] },
    { id: "28.5", title: "Quasimodo deep dive", pages: [119, 120, 121, 122, 123, 124] },
    { id: "28.6", title: "Engulfing order block", pages: [125] },
    { id: "28.7", title: "Liquidity types and inducement", pages: [126, 127, 128, 129, 130] },
    { id: "28.8", title: "Trendline 1-2-3 system", pages: [131, 132, 133, 134, 135, 136, 137] },
    { id: "28.9", title: "MSS and key level stacks", pages: [138, 139] },
    { id: "28.10", title: "Fibonacci Circle + Key 45 degree", pages: [140, 141, 142, 143, 144] },
    { id: "28.11", title: "Fibonacci settings panels", pages: [145, 146, 147] },
    { id: "28.12", title: "CRT plus Fibonacci", pages: [148, 149, 150, 151] },
    { id: "28.13", title: "ICT Ts 45 degree tool", pages: [152] },
    { id: "closing", title: "Closing note", pages: [153] },
    { id: "qc", title: "Quality-control notes (added, not original)", pages: [154] }
  ],
  strategies: Object.values(STRATEGY_CATALOG),
  chart_references: CHART_REFERENCES
};

// src/engine/apa.ts
var APA_STRATEGY_ID = "STRAT_APA_BREAKOUT";
var APA_FRAME_SECONDS = 14400;
var APA_DEFAULTS = { pivotLeft: 5, pivotRight: 5, minMovePct: 0.2, anchor: "wick", atrPeriod: 14 };
var APA_RULES = [
  { id: "structure", kind: "CONFIRMED", text: "Bullish: LOW, HIGH, HIGHER LOW, HIGHER HIGH. Bearish: HIGH, LOW, LOWER HIGH, LOWER LOW." },
  { id: "key", kind: "CONFIRMED", text: "KEY is a diagonal from the LOW to the HIGHER LOW (bullish), or the HIGH to the LOWER HIGH (bearish), projected forward by bar index." },
  { id: "po1", kind: "CONFIRMED", text: "PO1 is a horizontal level at the previous opposing structural pivot: the HIGH for BUY, the LOW for SELL." },
  { id: "confirm", kind: "CONFIRMED", text: "Confirmation needs a completed 4H candle closing beyond PO1. Wicks and unfinished candles do not count." },
  { id: "pivot", kind: "ENGINEERING_ASSUMPTION", text: "Pivot = extreme over 5 bars to the left and 5 to the right. It is only used after the 5th bar has closed." },
  { id: "move", kind: "ENGINEERING_ASSUMPTION", text: "Alternating swings must move at least 0.20% to count as structure. Minor fluctuations are ignored." },
  { id: "anchor", kind: "ENGINEERING_ASSUMPTION", text: "Structural points use wick highs and lows. Close anchoring is available as a setting." },
  { id: "breakout", kind: "ENGINEERING_ASSUMPTION", text: "The breakout is the first completed 4H close beyond PO1 after PO1 formed." },
  { id: "invalid", kind: "ENGINEERING_ASSUMPTION", text: "A confirmed pivot beyond the structural LOW (or HIGH) before the breakout invalidates the structure." },
  { id: "pivot-rule", kind: "UNRESOLVED", text: "Exact pivot confirmation requirement and minimum structural movement are not verified against the source." },
  { id: "key-break", kind: "UNRESOLVED", text: "Whether a KEY break invalidates the setup is not defined. The engine does not invalidate on a KEY break." },
  { id: "planning", kind: "UNRESOLVED", text: "Entry, stop-loss and take-profit rules are not verified. Manual input required." }
];
function checkCandles(candles, frameSeconds) {
  const fatal = [];
  const warnings = [];
  let prev = null;
  let gaps = 0;
  candles.forEach((k, i) => {
    const nums = [k.o, k.h, k.l, k.c];
    if (!nums.every((v) => Number.isFinite(v))) fatal.push(`Candle ${i} has a non-numeric price.`);
    else if (k.l <= 0 || k.h < k.l || k.h < Math.max(k.o, k.c) || k.l > Math.min(k.o, k.c)) fatal.push(`Candle ${i} has invalid OHLC values.`);
    if (k.t !== void 0) {
      if (prev !== null) {
        if (k.t === prev) fatal.push(`Duplicate candle time ${k.t}.`);
        else if (k.t < prev) fatal.push(`Candles are out of order at index ${i}.`);
        else if (k.t - prev > frameSeconds * 1.5) gaps++;
      }
      prev = k.t;
    }
  });
  if (gaps) warnings.push(`${gaps} gap(s) longer than one bar. These may be market closures or missing candles. Bar indexes are not adjusted.`);
  return { fatal: fatal.slice(0, 5), warnings };
}
function pivots(hi, lo, left, right, upto) {
  const out = [];
  for (let i = left; i + right <= upto; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (j < i) {
        if (hi[j] >= hi[i]) isHigh = false;
        if (lo[j] <= lo[i]) isLow = false;
      } else {
        if (hi[j] > hi[i]) isHigh = false;
        if (lo[j] < lo[i]) isLow = false;
      }
    }
    if (isHigh) out.push({ type: "H", index: i, price: hi[i], confirmedAt: i + right });
    if (isLow) out.push({ type: "L", index: i, price: lo[i], confirmedAt: i + right });
  }
  return out;
}
function structuralSwings(piv, minMovePct) {
  const out = [];
  for (const p of piv) {
    const last = out[out.length - 1];
    if (!last) {
      out.push(p);
    } else if (p.type === last.type) {
      if (p.type === "H" && p.price > last.price || p.type === "L" && p.price < last.price) out[out.length - 1] = p;
    } else if (Math.abs(p.price - last.price) / last.price * 100 >= minMovePct) {
      out.push(p);
    }
  }
  return out;
}
function atrAt(c, i, period) {
  if (i < 1 || i >= c.length) return null;
  const from = Math.max(1, i - period + 1);
  let sum = 0;
  let count = 0;
  for (let k = from; k <= i; k++) {
    sum += Math.max(c[k].h - c[k].l, Math.abs(c[k].h - c[k - 1].c), Math.abs(c[k].l - c[k - 1].c));
    count++;
  }
  return count ? sum / count : null;
}
function projectKey(key, index) {
  return key.from.price + key.slope * (index - key.from.index);
}
var ROLES = {
  BUY: ["LOW", "HIGH", "HL", "HH"],
  SELL: ["HIGH", "LOW", "LH", "LL"]
};
function matchFull(w) {
  if (w[0].type === "L" && w[1].type === "H" && w[2].type === "L" && w[3].type === "H" && w[2].price > w[0].price && w[3].price > w[1].price) return "BUY";
  if (w[0].type === "H" && w[1].type === "L" && w[2].type === "H" && w[3].type === "L" && w[2].price < w[0].price && w[3].price < w[1].price) return "SELL";
  return null;
}
function findStructure(s) {
  for (const e of [s.length - 1, s.length - 2]) {
    if (e < 3) continue;
    const w = s.slice(e - 3, e + 1);
    const d = matchFull(w);
    if (d) return { direction: d, forming: false, w };
  }
  if (s.length >= 3) {
    const w = s.slice(-3);
    if (w[0].type === "L" && w[1].type === "H" && w[2].type === "L" && w[2].price > w[0].price) return { direction: "BUY", forming: true, w };
    if (w[0].type === "H" && w[1].type === "L" && w[2].type === "H" && w[2].price < w[0].price) return { direction: "SELL", forming: true, w };
  }
  return null;
}
function detectApa(candles, frameSeconds = APA_FRAME_SECONDS, overrides = {}) {
  const cfg = { ...APA_DEFAULTS, ...overrides };
  const n = candles.length;
  const last = n - 1;
  const report = checkCandles(candles, frameSeconds);
  const timeOf = (i) => candles[i]?.t ?? null;
  const base = (status, reason2, extra = {}) => ({
    strategyId: APA_STRATEGY_ID,
    variant: null,
    direction: null,
    status,
    reason: reason2,
    explanation: reason2,
    points: [],
    key: null,
    po1: null,
    confirmation: null,
    extension: null,
    checks: [],
    stopLoss: null,
    takeProfit: null,
    planning: "Manual input required",
    dataIssues: [...report.fatal, ...report.warnings],
    lastIndex: last,
    rules: APA_RULES,
    ...extra
  });
  if (report.fatal.length) return base("UNCLEAR", `Data problem: ${report.fatal[0]} Classification is withheld until the feed is clean.`);
  const minBars = cfg.pivotLeft + cfg.pivotRight + 4;
  if (n < minBars) return base("UNCLEAR", `Only ${n} closed candles. At least ${minBars} are needed before a swing can be confirmed.`);
  const hi = candles.map((k) => cfg.anchor === "wick" ? k.h : Math.max(k.o, k.c));
  const lo = candles.map((k) => cfg.anchor === "wick" ? k.l : Math.min(k.o, k.c));
  const piv = pivots(hi, lo, cfg.pivotLeft, cfg.pivotRight, last);
  const swings2 = structuralSwings(piv, cfg.minMovePct);
  const found = findStructure(swings2);
  if (!found) return base("NO_SETUP", "No LOW-HIGH-HIGHER LOW (or HIGH-LOW-LOWER HIGH) sequence of structural swings is present on the closed 4H candles.");
  const dir = found.direction;
  const roles = ROLES[dir];
  const points = found.w.map((p, i) => ({ role: roles[i], index: p.index, time: timeOf(p.index), price: p.price, confirmedAt: p.confirmedAt }));
  const key = {
    from: points[0],
    to: points[2],
    slope: (points[2].price - points[0].price) / (points[2].index - points[0].index)
  };
  const po1Point = points[1];
  const po1 = { price: po1Point.price, index: po1Point.index, time: po1Point.time };
  const variant = dir === "BUY" ? "APA_BUY" : "APA_SELL";
  const V = dir === "BUY" ? "BUY" : "SELL";
  const frameName = frameSeconds === APA_FRAME_SECONDS ? "4H" : `${frameSeconds}s`;
  const roleList = points.map((p) => p.role).join(" \u2192 ");
  if (found.forming) {
    const reason2 = `${V} structure forming on ${frameName}: ${roleList} identified. HIGHER HIGH (or LOWER LOW) not yet formed.`;
    return base("FORMING", reason2, {
      variant,
      direction: dir,
      points,
      key,
      po1,
      explanation: `APA ${V} forming on ${frameName}. ${roleList} is in place. The KEY connects ${points[0].role} and ${points[2].role}. PO1 is the ${po1Point.role} at ${po1.price}. The structure is incomplete until the ${dir === "BUY" ? "HIGHER HIGH" : "LOWER LOW"} forms.`,
      checks: [
        { id: "data", label: "Clean closed 4H candles", state: "pass", detail: "No duplicates, gaps are reported only." },
        { id: "structure", label: "Structure points", state: "wait", detail: `${roleList} identified. Waiting for ${dir === "BUY" ? "HH" : "LL"}.` },
        { id: "key", label: "KEY trendline drawn", state: "pass", detail: `Diagonal from ${points[0].role} to ${points[2].role}.` },
        { id: "po1", label: "PO1 level drawn", state: "pass", detail: `Horizontal at ${po1.price} (${po1Point.role}).` },
        { id: "breakout", label: "4H candle closes beyond PO1", state: "unknown", detail: "Cannot be checked until the structure is complete." },
        { id: "invalid", label: "Structural extreme intact", state: "pass", detail: "No break of the structural extreme." },
        { id: "planning", label: "Entry, SL and TP", state: "unknown", detail: "Manual input required." }
      ]
    });
  }
  let confirmIdx = -1;
  for (let k = po1.index + 1; k <= last; k++) {
    const beyond = dir === "BUY" ? candles[k].c > po1.price : candles[k].c < po1.price;
    if (beyond) {
      confirmIdx = k;
      break;
    }
  }
  const breaker = piv.find(
    (p) => p.index > po1.index && p.confirmedAt <= last && (confirmIdx < 0 || p.confirmedAt < confirmIdx) && (dir === "BUY" ? p.type === "L" && p.price < points[0].price : p.type === "H" && p.price > points[0].price)
  );
  const closeNow = candles[last].c;
  const ext = dir === "BUY" ? closeNow - po1.price : po1.price - closeNow;
  const atr = atrAt(candles, last, cfg.atrPeriod);
  const extension2 = { price: ext, atr: atr && atr > 0 ? ext / atr : null };
  const structuralName = dir === "BUY" ? "LOW" : "HIGH";
  const common = {
    variant,
    direction: dir,
    points,
    key,
    po1,
    extension: extension2,
    checks: []
  };
  const structureCheck = {
    id: "structure",
    label: "LOW-HIGH-HL-HH (or mirror) identified",
    state: "pass",
    detail: `${roleList}. ${dir === "BUY" ? "HL is above LOW and HH is above HIGH." : "LH is below HIGH and LL is below LOW."}`
  };
  const keyCheck = { id: "key", label: "KEY trendline drawn", state: "pass", detail: `Diagonal from ${points[0].role} (bar ${points[0].index}) to ${points[2].role} (bar ${points[2].index}).` };
  const po1Check = { id: "po1", label: "PO1 level drawn", state: "pass", detail: `Horizontal at ${po1.price}, the ${po1Point.role} (bar ${po1.index}).` };
  const planning = { id: "planning", label: "Entry, SL and TP", state: "unknown", detail: "Manual input required. No verified rule for APA." };
  const killCheck = { id: "key-break", label: "KEY break invalidation", state: "unknown", detail: "Unresolved in the source. Not applied." };
  const dataCheck = { id: "data", label: "Clean closed 4H candles", state: "pass", detail: report.warnings.length ? report.warnings[0] : "No duplicates, out-of-order rows or invalid OHLC." };
  if (breaker) {
    const reason2 = `${V} structure invalidated: a pivot low at ${breaker.price} (bar ${breaker.index}) broke the structural ${structuralName} before any 4H close beyond PO1.`;
    return base("INVALIDATED", reason2, {
      ...common,
      explanation: `APA ${V} on ${frameName} is invalidated. The structural ${structuralName} at ${points[0].price} was broken before a completed 4H candle closed beyond PO1 (${po1.price}).`,
      confirmation: null,
      checks: [
        dataCheck,
        structureCheck,
        keyCheck,
        po1Check,
        { id: "breakout", label: "4H candle closes beyond PO1", state: "fail", detail: "Structure was broken before a qualifying close." },
        { id: "invalid", label: "Structural extreme intact", state: "fail", detail: `Broken at ${breaker.price} (bar ${breaker.index}).` },
        planning,
        killCheck
      ]
    });
  }
  if (confirmIdx >= 0) {
    const cl = candles[confirmIdx].c;
    const reason2 = `${V} breakout CONFIRMED: a completed 4H candle closed at ${cl} beyond PO1 ${po1.price}. Confirms the breakout only; entry is manual.`;
    return base("CONFIRMED", reason2, {
      ...common,
      variant,
      confirmation: { index: confirmIdx, time: timeOf(confirmIdx), close: cl },
      explanation: `APA ${V} on ${frameName}. ${roleList} formed. The KEY connects ${points[0].role} and ${points[2].role}. PO1 is the ${po1Point.role} at ${po1.price}. A completed 4H candle closed at ${cl} beyond PO1. Price is ${extension2.atr !== null ? extension2.atr.toFixed(2) + " ATR" : extension2.price} beyond PO1 now. Whether this entry is late is the trader's decision.`,
      checks: [
        dataCheck,
        structureCheck,
        keyCheck,
        po1Check,
        { id: "breakout", label: "4H candle closes beyond PO1", state: "pass", detail: `Bar ${confirmIdx} closed at ${cl}.` },
        { id: "invalid", label: "Structural extreme intact", state: "pass", detail: "No break of the structural extreme before the breakout." },
        planning,
        killCheck
      ]
    });
  }
  const reason = `${V} structure formed. Awaiting confirmation: no completed 4H candle has closed beyond PO1 ${po1.price}.`;
  return base("AWAITING_CONFIRMATION", reason, {
    ...common,
    explanation: `APA ${V} on ${frameName}. ${roleList} formed. The KEY connects ${points[0].role} and ${points[2].role}. PO1 is the ${po1Point.role} at ${po1.price}. No completed 4H candle has closed beyond PO1 yet. Wicks past PO1 do not count.`,
    checks: [
      dataCheck,
      structureCheck,
      keyCheck,
      po1Check,
      { id: "breakout", label: "4H candle closes beyond PO1", state: "wait", detail: `Latest close ${closeNow} is ${dir === "BUY" ? "not above" : "not below"} PO1 ${po1.price}.` },
      { id: "invalid", label: "Structural extreme intact", state: "pass", detail: "No break of the structural extreme." },
      planning,
      killCheck
    ]
  });
}

// src/engine/strategies/shared.ts
function makeSetupId(symbol, strategyId, variant, anchorKey) {
  const raw = `${symbol}|${strategyId}|${variant}|${anchorKey}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) h = Math.imul(h ^ raw.charCodeAt(i), 16777619);
  return `${strategyId}_${symbol}_${(h >>> 0).toString(36)}`;
}
function buildSetupResult(params) {
  const spec = STRATEGY_CATALOG[params.strategyId];
  const setupId2 = makeSetupId(params.symbol, params.strategyId, params.variant, params.anchorKey);
  const passedConditions = params.checks.filter((c) => c.state === "pass").map((c) => c.label);
  const missingConditions = params.checks.filter((c) => c.state === "pending").map((c) => `${c.label}: ${c.detail}`);
  const unresolvedConditions = [
    ...params.checks.filter((c) => c.state === "unclear").map((c) => `${c.label}: ${c.detail}`),
    ...spec.rules.filter((r) => r.kind === "UNRESOLVED").map((r) => r.text)
  ];
  const governance = spec.rules.map((r) => ({
    id: r.id,
    kind: r.kind,
    text: r.text,
    pages: r.pages
  }));
  return {
    setupId: setupId2,
    strategyId: params.strategyId,
    strategyName: spec.name,
    variant: params.variant,
    direction: params.direction,
    primaryTimeframe: params.primaryTimeframe,
    executionTimeframe: params.executionTimeframe,
    status: params.status,
    statusReason: params.statusReason,
    explanation: params.explanation,
    structuralPoints: params.structuralPoints,
    trendlines: params.trendlines,
    horizontalLevels: params.horizontalLevels,
    zones: params.zones,
    confirmation: params.confirmation,
    extension: params.extension,
    planning: params.planning,
    checks: params.checks,
    passedConditions,
    missingConditions,
    invalidationConditions: params.invalidationConditions,
    unresolvedConditions: [...new Set(unresolvedConditions)],
    governance,
    drawings: params.drawings.map((d) => ({ ...d, setupId: setupId2 })),
    refPages: [...spec.pages]
  };
}

// src/engine/strategies/apa.ts
function evaluateApaStrategy(symbol, mkt, h4Candles, viewedTf, settings) {
  if (!h4Candles || !h4Candles.length) return [];
  const minMovePct = settings.apaMinMovePct ?? mkt.calibration.minMovePct;
  const res = detectApa(h4Candles, 14400, {
    pivotLeft: settings.pivotLeft,
    pivotRight: settings.pivotRight,
    minMovePct,
    anchor: settings.apaAnchor
  });
  if (res.status === "NO_SETUP" || !res.direction || !res.variant) {
    if (res.status === "UNCLEAR" && res.dataIssues.length > 0) {
      return [
        buildSetupResult({
          symbol,
          strategyId: "STRAT_APA_BREAKOUT",
          variant: "APA_UNCLEAR",
          direction: "BUY",
          primaryTimeframe: "H4",
          executionTimeframe: "M15",
          status: "UNCLEAR",
          statusReason: res.reason,
          explanation: res.explanation,
          anchorKey: "UNCLEAR",
          structuralPoints: [],
          trendlines: [],
          horizontalLevels: [],
          zones: [],
          confirmation: { confirmed: false, index: null, time: null, price: null, rule: "Completed 4H close beyond PO1 required." },
          extension: null,
          planning: {
            planningStatus: "MANUAL_INPUT_REQUIRED",
            entry: null,
            entryBasis: "Manual input required",
            stopLoss: null,
            stopBasis: "Manual input required (no verified APA SL rule)",
            takeProfits: [],
            invalidationLevel: null,
            invalidationRule: "Unresolved in source",
            riskReward: null,
            note: "Manual input required. Data or history insufficient for APA classification."
          },
          checks: [
            {
              id: "apa-data",
              label: "Clean 4H history",
              state: "unclear",
              detail: res.reason,
              governance: "CONFIRMED"
            }
          ],
          invalidationConditions: ["Clean 4H candle history required before classification."],
          drawings: []
        })
      ];
    }
    return [];
  }
  const dir = res.direction;
  const status = res.status;
  const sameTf = viewedTf === "H4";
  const points = res.points.map((p) => ({
    role: p.role,
    index: p.index,
    time: p.time,
    price: p.price,
    confirmedAt: p.confirmedAt,
    timeframe: "H4"
  }));
  const drawings = [];
  if (sameTf) {
    for (const pt of points) {
      drawings.push({
        id: `apa-pt-${pt.role}-${pt.index}`,
        strategyId: "STRAT_APA_BREAKOUT",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: pt.role,
        purpose: `APA structural ${pt.role} (${settings.apaAnchor} anchor)`,
        timeframe: "H4",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: pt.index, time: pt.time, price: pt.price }],
        colorRole: dir === "BUY" ? "buy" : "sell"
      });
    }
  }
  if (res.key && sameTf) {
    drawings.push({
      id: `apa-key-${res.key.from.index}-${res.key.to.index}`,
      strategyId: "STRAT_APA_BREAKOUT",
      type: "EXTENDED_TRENDLINE",
      category: "trendlines",
      label: "KEY",
      purpose: `Diagonal KEY trendline connecting ${res.key.from.role} -> ${res.key.to.role}`,
      timeframe: "H4",
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [
        { index: res.key.from.index, time: res.key.from.time, price: res.key.from.price },
        { index: res.key.to.index, time: res.key.to.time, price: res.key.to.price }
      ],
      slope: res.key.slope,
      colorRole: "ink",
      style: "solid"
    });
  }
  const po1Lifecycle = {
    creationIndex: res.po1 ? res.po1.index : 0,
    creationTime: res.po1 ? res.po1.time : null,
    originalRole: dir === "BUY" ? "PO1_HIGH" : "PO1_LOW",
    currentRole: res.confirmation ? "PO1_BROKEN_CONFIRMED" : "PO1_AWAITING_CLOSE",
    lifecycle: res.confirmation ? "FLIPPED_FRESH" : "FRESH_UNTOUCHED",
    touchCount: 0,
    firstTouch: null,
    lastTouch: null,
    breakTime: res.confirmation?.time ?? null,
    breakIndex: res.confirmation?.index ?? null,
    flipTime: res.confirmation?.time ?? null,
    flipIndex: res.confirmation?.index ?? null,
    retestHistory: [],
    invalidationReason: status === "INVALIDATED" ? res.reason : null
  };
  if (res.po1) {
    drawings.push({
      id: `apa-po1-${res.po1.index}`,
      strategyId: "STRAT_APA_BREAKOUT",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "PO1",
      purpose: `Horizontal PO1 at ${points[1]?.role ?? "opposing pivot"}`,
      timeframe: viewedTf,
      lifecycle: po1Lifecycle.lifecycle,
      confirmed: !!res.confirmation,
      anchors: [{ index: sameTf ? res.po1.index : 0, time: res.po1.time, price: res.po1.price }],
      colorRole: "pink",
      style: "solid"
    });
  }
  if (res.confirmation && sameTf) {
    drawings.push({
      id: `apa-conf-${res.confirmation.index}`,
      strategyId: "STRAT_APA_BREAKOUT",
      type: "CANDLE_HIGHLIGHT",
      category: "confirmation",
      label: "CONFIRMATION (4H CLOSE)",
      purpose: "Completed 4H candle closed beyond PO1",
      timeframe: "H4",
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: res.confirmation.index, time: res.confirmation.time, price: res.confirmation.close }],
      colorRole: dir === "BUY" ? "buy" : "sell"
    });
  }
  const checks = res.checks.map((c) => ({
    id: `apa-${c.id}`,
    label: c.label,
    state: c.state === "wait" ? "pending" : c.state === "unknown" ? "unclear" : c.state,
    detail: c.detail,
    governance: c.id === "key-break" || c.id === "planning" ? "UNRESOLVED" : c.id === "structure" || c.id === "key" || c.id === "po1" || c.id === "breakout" ? "CONFIRMED" : "ENGINEERING_ASSUMPTION",
    pages: [4, 36, 37]
  }));
  const lastIdx = h4Candles.length - 1;
  return [
    buildSetupResult({
      symbol,
      strategyId: "STRAT_APA_BREAKOUT",
      variant: res.variant,
      direction: dir,
      primaryTimeframe: "H4",
      executionTimeframe: "M15",
      status,
      statusReason: res.reason,
      explanation: `${res.explanation} Calibrated swing threshold for ${mkt.id}: ${minMovePct.toFixed(2)}%.`,
      anchorKey: `${points.map((p) => p.index).join("-")}_${settings.apaAnchor}`,
      structuralPoints: points,
      trendlines: res.key ? [
        {
          label: "KEY",
          from: { index: res.key.from.index, time: res.key.from.time, price: res.key.from.price },
          to: { index: res.key.to.index, time: res.key.to.time, price: res.key.to.price },
          slope: res.key.slope,
          touches: 2,
          projectedNow: projectKey(res.key, lastIdx)
        }
      ] : [],
      horizontalLevels: res.po1 ? [
        {
          label: "PO1",
          price: res.po1.price,
          originIndex: res.po1.index,
          originTime: res.po1.time,
          lifecycle: po1Lifecycle
        }
      ] : [],
      zones: [],
      confirmation: {
        confirmed: !!res.confirmation,
        index: res.confirmation?.index ?? null,
        time: res.confirmation?.time ?? null,
        price: res.confirmation?.close ?? null,
        rule: "Completed 4H candle closing beyond PO1 (wicks and unfinished candles excluded)."
      },
      extension: res.po1 && res.extension ? {
        referenceLabel: "PO1",
        referencePrice: res.po1.price,
        distancePrice: res.extension.price,
        distanceAtr: res.extension.atr
      } : null,
      planning: {
        planningStatus: "MANUAL_INPUT_REQUIRED",
        entry: res.confirmation ? res.confirmation.close : null,
        entryBasis: res.confirmation ? "15M execution & pullback timing is left to the trader (Section 4.8). PO1 reference shown." : "Awaiting completed 4H close beyond PO1.",
        stopLoss: null,
        stopBasis: "Manual input required (no verified APA stop-loss rule in source).",
        takeProfits: [],
        invalidationLevel: points[0]?.price ?? null,
        invalidationRule: `Engineering assumption: pivot beyond structural ${dir === "BUY" ? "LOW" : "HIGH"} before breakout invalidates structure. KEY-break invalidation is UNRESOLVED.`,
        riskReward: null,
        note: "Manual input required for SL and TP. Late-entry and pullback assessment on 15M belongs to the trader."
      },
      checks,
      invalidationConditions: [
        `Confirmed pivot beyond structural ${dir === "BUY" ? "LOW" : "HIGH"} (${points[0]?.price.toFixed(mkt.decimals) ?? "n/a"}) before 4H breakout close.`,
        "KEY trendline break invalidation remains UNRESOLVED in source."
      ],
      drawings
    })
  ];
}

// src/engine/timezone.ts
var formatters = /* @__PURE__ */ new Map();
function getFormatter(timeZone) {
  let fmt = formatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    });
    formatters.set(timeZone, fmt);
  }
  return fmt;
}
function getLocalParts(epochSec, timeZone) {
  const parts = getFormatter(timeZone).formatToParts(new Date(epochSec * 1e3));
  const v = (t) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const pad = (n) => String(n).padStart(2, "0");
  const year = v("year");
  const month = v("month");
  const day = v("day");
  const hour = v("hour");
  const minute = v("minute");
  const second = v("second");
  const dayKey = `${year}-${pad(month)}-${pad(day)}`;
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayKey,
    minutesOfDay: hour * 60 + minute,
    isoFormatted: `${dayKey} ${pad(hour)}:${pad(minute)}`
  };
}
function isLondonKillzone(epochSec) {
  const { minutesOfDay } = getLocalParts(epochSec, "Europe/London");
  return minutesOfDay >= 8 * 60 && minutesOfDay < 10 * 60;
}
function extractAsianRange(candles, evalEpochSec) {
  const targetDay = getLocalParts(evalEpochSec, "Europe/London").dayKey;
  let high = -Infinity;
  let low = Infinity;
  let startIndex = -1;
  let endIndex = -1;
  let count = 0;
  for (let i = 0; i < candles.length; i++) {
    const t = candles[i].t;
    if (t === void 0) continue;
    const lp = getLocalParts(t, "Europe/London");
    if (lp.dayKey === targetDay && lp.minutesOfDay >= 0 && lp.minutesOfDay < 6 * 60) {
      if (startIndex < 0) startIndex = i;
      endIndex = i;
      high = Math.max(high, candles[i].h);
      low = Math.min(low, candles[i].l);
      count++;
    }
  }
  if (count >= 3 && Number.isFinite(high) && Number.isFinite(low)) {
    return { dayKey: targetDay, high, low, startIndex, endIndex, candleCount: count };
  }
  return null;
}
function nyKillzone(epochSec) {
  const { minutesOfDay } = getLocalParts(epochSec, "America/New_York");
  if (minutesOfDay >= 120 && minutesOfDay < 300) return "LONDON_OPEN";
  if (minutesOfDay >= 420 && minutesOfDay < 600) return "NY_AM_KILLZONE";
  if (minutesOfDay >= 810 && minutesOfDay < 960) return "NY_PM_KILLZONE";
  return "OUT_OF_SESSION";
}
function quarterlyWindow(epochSec, tz = "America/New_York") {
  const { minutesOfDay } = getLocalParts(epochSec, tz);
  const blockIdx = Math.floor(minutesOfDay / 90);
  const quarters = ["Q1 (A)", "Q2 (M)", "Q3 (D)", "Q4 (X)"];
  const quarter = quarters[blockIdx % 4];
  const session = blockIdx < 4 ? "ASIA" : blockIdx < 8 ? "LONDON" : blockIdx < 12 ? "NY_AM" : "NY_PM";
  const startM = blockIdx * 90;
  const endM = startM + 90;
  const fmt = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return { session, quarter, bandLabel: `${session} ${quarter} (${fmt(startM)}-${fmt(endM)} ${tz})` };
}

// src/engine/strategies/crt.ts
function evaluateCrtStrategy(symbol, mkt, frames, viewedTf, settings) {
  const results = [];
  results.push(...evaluateCrt4h30m(symbol, mkt, frames.h4, frames.m30, viewedTf));
  results.push(...evaluateCrtNy1h15m(symbol, mkt, frames.h1, frames.m15, viewedTf, settings));
  return results;
}
function evaluateCrt4h30m(symbol, mkt, h4, m30, viewedTf) {
  if (!h4 || h4.length < 15) return [];
  const h4Atr = atrSeries(h4);
  const h4Levels = detectMsnrAndOclLevels(h4, h4Atr, mkt);
  const lastIdx = h4.length - 1;
  const refIdx = lastIdx - 1;
  const ref = h4[refIdx];
  const test = h4[lastIdx];
  const crtH = ref.h;
  const crtL = ref.l;
  const bullSweepReclaim = test.l < crtL && test.c >= crtL;
  const bearSweepReclaim = test.h > crtH && test.c <= crtH;
  if (!bullSweepReclaim && !bearSweepReclaim) return [];
  const dir = bullSweepReclaim ? "BUY" : "SELL";
  const msnrHit = h4Levels.find(
    (l) => l.direction === dir && l.price >= crtL - 0.5 * (h4Atr[refIdx] || 1e-6) && l.price <= crtH + 0.5 * (h4Atr[refIdx] || 1e-6)
  );
  let m30ConfirmIdx = -1;
  let keyEntry = (crtH + crtL) / 2;
  if (m30 && m30.length >= 16) {
    const m30Atr = atrSeries(m30);
    const obs = detectEngulfingOBs(m30.slice(-24), m30Atr.slice(-24));
    const ob = obs.find((o) => o.direction === dir);
    if (ob) keyEntry = ob.mid;
    const recent30 = m30.slice(-12);
    for (let k = 1; k < recent30.length; k++) {
      const ok = dir === "BUY" ? recent30[k].c > recent30[k - 1].h : recent30[k].c < recent30[k - 1].l;
      if (ok) {
        m30ConfirmIdx = m30.length - 12 + k;
        break;
      }
    }
  }
  const status = msnrHit && m30ConfirmIdx >= 0 ? "CONFIRMED" : "AWAITING_CONFIRMATION";
  const statusReason = status === "CONFIRMED" ? `4H CRT ${dir === "BUY" ? "CRT L" : "CRT H"} swept and reclaimed at MSNR zone with 30M shift.` : !msnrHit ? `4H CRT sweep-and-reclaim detected, but no aligned MSNR zone at range.` : `4H CRT sweep-and-reclaim detected; awaiting 30M entry confirmation.`;
  const sl = dir === "BUY" ? Math.min(crtL, test.l) : Math.max(crtH, test.h);
  const tp1 = dir === "BUY" ? crtH : crtL;
  const rangeSpan = crtH - crtL;
  const tpMax = dir === "BUY" ? crtH + rangeSpan : crtL - rangeSpan;
  const same4h = viewedTf === "H4";
  const rangeLifecycle = {
    creationIndex: refIdx,
    creationTime: ref.t ?? null,
    originalRole: "CRT_4H_RANGE",
    currentRole: `${dir}_RECLAIMED`,
    lifecycle: "TESTED_UNFRESH",
    touchCount: 1,
    firstTouch: { index: lastIdx, time: test.t ?? null },
    lastTouch: { index: lastIdx, time: test.t ?? null },
    breakTime: null,
    breakIndex: null,
    flipTime: null,
    flipIndex: null,
    retestHistory: [{ index: lastIdx, time: test.t ?? null, price: dir === "BUY" ? test.l : test.h, role: "CRT_SWEEP" }],
    invalidationReason: null
  };
  const drawings = [
    {
      id: `crt4h-h-${refIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "CRT H",
      purpose: "4H CRT reference candle high",
      timeframe: viewedTf,
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: same4h ? refIdx : 0, time: ref.t ?? null, price: crtH }],
      colorRole: "sell"
    },
    {
      id: `crt4h-l-${refIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "CRT L",
      purpose: "4H CRT reference candle low",
      timeframe: viewedTf,
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: same4h ? refIdx : 0, time: ref.t ?? null, price: crtL }],
      colorRole: "buy"
    },
    {
      id: `crt4h-key-${refIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "HORIZONTAL_LINE",
      category: "levels",
      label: "KEY LEVEL (CRT)",
      purpose: "Immediate CRT entry/confluence level inside range",
      timeframe: viewedTf,
      lifecycle: "ACTIVE",
      confirmed: status === "CONFIRMED",
      anchors: [{ index: same4h ? refIdx : 0, time: ref.t ?? null, price: keyEntry }],
      colorRole: "pink",
      style: "double"
    }
  ];
  if (same4h) {
    drawings.push({
      id: `crt4h-sweep-${lastIdx}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "CANDLE_HIGHLIGHT",
      category: "confirmation",
      label: "CRT SWEEP RECLAIM",
      purpose: "4H candle swept CRT boundary and closed back inside range",
      timeframe: "H4",
      lifecycle: "ACTIVE",
      confirmed: true,
      anchors: [{ index: lastIdx, time: test.t ?? null, price: test.c }],
      colorRole: dir === "BUY" ? "buy" : "sell"
    });
  }
  const checks = [
    {
      id: "crt4-range",
      label: "4H CRT H / CRT L reference candle",
      state: "pass",
      detail: `Reference bar ${refIdx}: CRT L ${crtL.toFixed(mkt.decimals)}, CRT H ${crtH.toFixed(mkt.decimals)}.`,
      governance: "CONFIRMED",
      pages: [148, 149]
    },
    {
      id: "crt4-msnr",
      label: "4H MSNR zone alignment",
      state: msnrHit ? "pass" : "pending",
      detail: msnrHit ? `Aligned with ${msnrHit.kind} at ${msnrHit.price.toFixed(mkt.decimals)}.` : "No aligned 4H MSNR zone found.",
      governance: "CONFIRMED",
      pages: [66, 67, 89, 90]
    },
    {
      id: "crt4-sweep",
      label: "Sweep & close back inside CRT range",
      state: "pass",
      detail: `Bar ${lastIdx} swept ${dir === "BUY" ? "CRT L" : "CRT H"} and closed inside at ${test.c.toFixed(mkt.decimals)}.`,
      governance: "CONFIRMED",
      pages: [148, 150]
    },
    {
      id: "crt4-30m",
      label: "30M entry confirmation",
      state: m30ConfirmIdx >= 0 ? "pass" : m30 ? "pending" : "unclear",
      detail: m30ConfirmIdx >= 0 ? `30M confirmation at bar ${m30ConfirmIdx}.` : m30 ? "Awaiting 30M shift." : "30M timeframe not loaded.",
      governance: "UNRESOLVED",
      pages: [66, 67, 88, 91]
    }
  ];
  const risk = Math.abs(keyEntry - sl);
  const reward = Math.abs(tp1 - keyEntry);
  return [
    buildSetupResult({
      symbol,
      strategyId: "STRAT_CRT_MODEL",
      variant: dir === "BUY" ? "CRT_4H_30M_BUY" : "CRT_4H_30M_SELL",
      direction: dir,
      primaryTimeframe: "H4",
      executionTimeframe: "M30",
      status,
      statusReason,
      explanation: `CRT 4H-30M (${dir}) on ${symbol}. 4H reference bar ${refIdx} marked CRT L ${crtL.toFixed(mkt.decimals)} and CRT H ${crtH.toFixed(mkt.decimals)}; bar ${lastIdx} swept and closed back inside. Page 91 lower detail missing in PDF.`,
      anchorKey: `4H30M-${refIdx}-${dir}`,
      structuralPoints: [
        { role: "Reference Candle", index: refIdx, time: ref.t ?? null, price: dir === "BUY" ? crtL : crtH, confirmedAt: refIdx, timeframe: "H4" },
        { role: "Sweep Reclaim", index: lastIdx, time: test.t ?? null, price: test.c, confirmedAt: lastIdx, timeframe: "H4" }
      ],
      trendlines: [],
      horizontalLevels: [
        { label: "CRT H", price: crtH, originIndex: refIdx, originTime: ref.t ?? null, lifecycle: rangeLifecycle },
        { label: "CRT L", price: crtL, originIndex: refIdx, originTime: ref.t ?? null, lifecycle: rangeLifecycle },
        { label: "KEY LEVEL", price: keyEntry, originIndex: refIdx, originTime: ref.t ?? null, lifecycle: rangeLifecycle }
      ],
      zones: [
        { label: "4H CRT Range", top: crtH, bottom: crtL, startIndex: refIdx, endIndex: lastIdx, lifecycle: rangeLifecycle }
      ],
      confirmation: {
        confirmed: status === "CONFIRMED",
        index: lastIdx,
        time: test.t ?? null,
        price: test.c,
        rule: "4H sweep & close back inside CRT range + MSNR + 30M entry."
      },
      extension: null,
      planning: {
        planningStatus: "PARTIAL_MANUAL_REQUIRED",
        entry: keyEntry,
        entryBasis: "30M OB / midpoint inside reclaimed CRT range (schematic pp. 150-151).",
        stopLoss: sl,
        stopBasis: "Beyond CRT sweep invalidation extreme (pp. 150-151).",
        takeProfits: [
          { label: "TP1", price: tp1, basis: "Opposite CRT range boundary (pp. 150-151)." },
          { label: "TP MAX", price: tpMax, basis: "1.0x CRT range projection (engineering assumption)." }
        ],
        invalidationLevel: sl,
        invalidationRule: `Close beyond CRT sweep extreme (${sl.toFixed(mkt.decimals)}).`,
        riskReward: risk > 0 ? reward / risk : null,
        note: "CRT schematic provides range extreme SL & opposite boundary TP1; verify manually (p. 91 partial missing)."
      },
      checks,
      invalidationConditions: [`4H candle close beyond ${sl.toFixed(mkt.decimals)} invalidates the CRT reclaim.`],
      drawings
    })
  ];
}
function evaluateCrtNy1h15m(symbol, mkt, h1, m15, viewedTf, settings) {
  if (!h1 || h1.length < 10 || !m15 || m15.length < 20) return [];
  const hasTimes = h1.some((c) => c.t !== void 0);
  if (!hasTimes) return [];
  const tz = settings.nyCrtTimezone;
  let idx13 = -1;
  let day13 = "";
  for (let i = h1.length - 1; i >= 0; i--) {
    const t = h1[i].t;
    if (t === void 0) continue;
    const lp = getLocalParts(t, tz);
    if (lp.hour === 13) {
      idx13 = i;
      day13 = lp.dayKey;
      break;
    }
  }
  if (idx13 < 0 || idx13 + 1 >= h1.length) return [];
  const c13 = h1[idx13];
  const c14 = h1[idx13 + 1];
  const rangeHigh = c13.h;
  const rangeLow = c13.l;
  const bullBo = c14.c > rangeHigh;
  const bearBo = c14.c < rangeLow;
  if (!bullBo && !bearBo) return [];
  const dir = bullBo ? "BUY" : "SELL";
  const t14End = (c14.t ?? 0) + 3600;
  const tapBars = m15.filter((b) => (b.t ?? 0) >= t14End);
  const m15Atr = atrSeries(m15);
  const obs = detectEngulfingOBs(m15, m15Atr).filter(
    (o) => o.direction === dir && o.bottom >= rangeLow - 0.3 * (m15Atr[m15Atr.length - 1] || 1e-6) && o.top <= rangeHigh + 0.3 * (m15Atr[m15Atr.length - 1] || 1e-6)
  );
  const entryZone = obs.length ? obs[obs.length - 1] : null;
  const targetMin = entryZone ? entryZone.bottom : rangeLow;
  const targetMax = entryZone ? entryZone.top : rangeHigh;
  let tapBar = null;
  let tapHour = null;
  for (const b of tapBars) {
    if (b.l <= targetMax && b.h >= targetMin) {
      tapBar = b;
      tapHour = b.t !== void 0 ? getLocalParts(b.t, tz).hour : null;
      break;
    }
  }
  const isNewsDelayed = tapHour !== null && tapHour >= 19 && mkt.assetClass === "INDICES";
  const status = tapBar && entryZone ? "CONFIRMED" : "AWAITING_CONFIRMATION";
  const statusReason = status === "CONFIRMED" ? `NY CRT ${dir}: 13:00 range broken at 14:00 and tapped into 15M OB at ${tapHour ?? "?"}:00 (${tz})${isNewsDelayed ? " (news-delayed US30 tap, p. 94)" : ""}.` : `13:00 range broken by 14:00 close; awaiting tap into 15M OB/SNR inside 13:00 range.`;
  const sameH1 = viewedTf === "H1";
  const rangeLifecycle = {
    creationIndex: idx13,
    creationTime: c13.t ?? null,
    originalRole: "CRT_1300_RANGE",
    currentRole: `${dir}_1400_BREAKOUT`,
    lifecycle: tapBar ? "TESTED_UNFRESH" : "FRESH_UNTOUCHED",
    touchCount: tapBar ? 1 : 0,
    firstTouch: tapBar ? { index: m15.indexOf(tapBar), time: tapBar.t ?? null } : null,
    lastTouch: tapBar ? { index: m15.indexOf(tapBar), time: tapBar.t ?? null } : null,
    breakTime: c14.t ?? null,
    breakIndex: idx13 + 1,
    flipTime: null,
    flipIndex: null,
    retestHistory: [],
    invalidationReason: null
  };
  const drawings = [
    {
      id: `crtny-range-${day13}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "SESSION_RANGE",
      category: "zones",
      label: "13:00 CRT RANGE",
      purpose: `13:00 1H Reference Range (${tz})`,
      timeframe: viewedTf,
      lifecycle: rangeLifecycle.lifecycle,
      confirmed: true,
      top: rangeHigh,
      bottom: rangeLow,
      anchors: [
        { index: sameH1 ? idx13 : 0, time: c13.t ?? null, price: rangeHigh },
        { index: sameH1 ? idx13 + 1 : 1, time: c14.t ?? null, price: rangeLow }
      ],
      colorRole: "gold"
    }
  ];
  if (entryZone) {
    drawings.push({
      id: `crtny-ob-${day13}`,
      strategyId: "STRAT_CRT_MODEL",
      type: "ZONE",
      category: "zones",
      label: "15M OB / ENTRY ZONE",
      purpose: "15M Order Block inside 13:00 CRT range",
      timeframe: viewedTf,
      lifecycle: "FRESH_UNTOUCHED",
      confirmed: !!tapBar,
      top: entryZone.top,
      bottom: entryZone.bottom,
      anchors: [
        { index: 0, time: m15[entryZone.obCandleIndex]?.t ?? null, price: entryZone.top },
        { index: m15.length - 1, time: m15[m15.length - 1]?.t ?? null, price: entryZone.bottom }
      ],
      colorRole: dir === "BUY" ? "buy" : "sell"
    });
  }
  return [
    buildSetupResult({
      symbol,
      strategyId: "STRAT_CRT_MODEL",
      variant: dir === "BUY" ? "CRT_NY_1H_15M_BUY" : "CRT_NY_1H_15M_SELL",
      direction: dir,
      primaryTimeframe: "H1",
      executionTimeframe: "M15",
      status,
      statusReason,
      explanation: `Time-boxed NY CRT 1H-15M (${dir}) on ${symbol} (${day13}, ref TZ=${tz}). 13:00 range [${rangeLow.toFixed(mkt.decimals)}\u2013${rangeHigh.toFixed(mkt.decimals)}] broken at 14:00 (${c14.c.toFixed(mkt.decimals)}). Note: Page 93 timezone conflict (9 AM NY vs 13:00 vs 2 PM Nigeria) is flagged as configurable.`,
      anchorKey: `NYCRT-${day13}-${tz}-${dir}`,
      structuralPoints: [
        { role: "13:00 Reference", index: idx13, time: c13.t ?? null, price: dir === "BUY" ? rangeHigh : rangeLow, confirmedAt: idx13, timeframe: "H1" },
        { role: "14:00 Breakout", index: idx13 + 1, time: c14.t ?? null, price: c14.c, confirmedAt: idx13 + 1, timeframe: "H1" }
      ],
      trendlines: [],
      horizontalLevels: [
        { label: "13:00 Range High", price: rangeHigh, originIndex: idx13, originTime: c13.t ?? null, lifecycle: rangeLifecycle },
        { label: "13:00 Range Low", price: rangeLow, originIndex: idx13, originTime: c13.t ?? null, lifecycle: rangeLifecycle }
      ],
      zones: [
        { label: "13:00 1H Range", top: rangeHigh, bottom: rangeLow, startIndex: idx13, endIndex: idx13 + 1, lifecycle: rangeLifecycle }
      ],
      confirmation: {
        confirmed: status === "CONFIRMED",
        index: tapBar ? m15.indexOf(tapBar) : null,
        time: tapBar?.t ?? null,
        price: tapBar?.c ?? null,
        rule: "14:00 breakout close + 15:00 tap into 15M OB/SBR/RBS/QM."
      },
      extension: null,
      planning: {
        planningStatus: "MANUAL_INPUT_REQUIRED",
        entry: entryZone ? entryZone.mid : null,
        entryBasis: entryZone ? "15M OB midpoint inside 13:00 range." : "Manual input required.",
        stopLoss: null,
        stopBasis: "Manual input required (exact NY CRT SL/TP rules unresolved).",
        takeProfits: [],
        invalidationLevel: dir === "BUY" ? rangeLow : rangeHigh,
        invalidationRule: `Close beyond opposite 13:00 range extreme.`,
        riskReward: null,
        note: "Manual input required for SL/TP. Reference timezone configurable due to Page 93 conflict."
      },
      checks: [
        {
          id: "crtny-tz",
          label: `Reference timezone (${tz}) \u2014 Page 93 conflict flagged`,
          state: "unclear",
          detail: "Page 93 notes 9 AM NY, 13:00 candle and 2 PM Nigeria do not agree. Using configurable setting.",
          governance: "UNRESOLVED",
          pages: [93]
        },
        {
          id: "crtny-14",
          label: "14:00 breakout close outside 13:00 range",
          state: "pass",
          detail: `14:00 bar closed at ${c14.c.toFixed(mkt.decimals)}.`,
          governance: "CONFIRMED",
          pages: [92, 93, 95]
        },
        {
          id: "crtny-tap",
          label: "15:00 tap (or ~20:00 US30 news tap) into 15M OB/SNR",
          state: tapBar && entryZone ? "pass" : "pending",
          detail: tapBar ? `Tapped at ${tapHour ?? "?"}:00 (${tz}).` : "Awaiting tap into 15M OB inside 13:00 range.",
          governance: "CONFIRMED",
          pages: [92, 93, 94, 95]
        }
      ],
      invalidationConditions: ["Close past opposite extreme of 13:00 reference candle."],
      drawings
    })
  ];
}

// src/engine/strategies/fiboStoryline.ts
function evaluateFiboStorylineStrategy(symbol, mkt, candles, ltfCandles, timeframe, executionTf, settings) {
  if (!candles || candles.length < 35) return [];
  const n = candles.length;
  const now = n - 1;
  const atr = atrSeries(candles);
  const lastAtr = atr[now] || 1e-6;
  const pivots2 = detectCausalPivots(candles, settings.pivotLeft, settings.pivotRight, "wick", now);
  const struct = analyzeMarketStructure(candles, timeframe, pivots2, mkt.calibration.minMovePct);
  const msnr = detectMsnrAndOclLevels(candles, atr, mkt);
  const bos = [...struct.events].reverse().find((e) => e.kind === "BOS" || e.kind === "MSS");
  if (!bos) return [];
  const dir = bos.direction;
  const originSwing = [...struct.swings].reverse().find((s) => s.index <= bos.index && s.type === (dir === "BUY" ? "L" : "H"));
  const destSwing = [...struct.swings].reverse().find((s) => s.index > (originSwing?.index ?? 0) && s.type === (dir === "BUY" ? "H" : "L"));
  if (!originSwing || !destSwing || destSwing.index <= originSwing.index) return [];
  const customRatios = FIBONACCI_SETS.msnr_custom.ratios;
  const out = [];
  for (const method of ["STEM_LEAVES", "TIES_NECK"]) {
    const originPrice = method === "STEM_LEAVES" ? originSwing.price : dir === "BUY" ? Math.min(candles[originSwing.index].o, candles[originSwing.index].c) : Math.max(candles[originSwing.index].o, candles[originSwing.index].c);
    const destPrice = destSwing.price;
    const span = Math.abs(destPrice - originPrice);
    if (span < 1.2 * lastAtr) continue;
    const fibLevels = customRatios.map((r) => ({
      ratio: r,
      price: dir === "BUY" ? destPrice - r * (destPrice - originPrice) : destPrice + r * (originPrice - destPrice)
    }));
    const keyBands = fibLevels.filter((f) => f.ratio >= 0.618 && f.ratio <= 0.822);
    const overlappingMsnr = [];
    for (const kb of keyBands) {
      const lvl = msnr.find((l) => l.direction === dir && Math.abs(l.price - kb.price) <= 0.35 * lastAtr);
      if (lvl) overlappingMsnr.push({ kb, lvl });
    }
    const firstOverlap = overlappingMsnr[0] ?? null;
    const ambiguousOverlap = overlappingMsnr.length > 1;
    const primaryKey = firstOverlap?.kb ?? fibLevels.find((f) => f.ratio === 0.618) ?? keyBands[0];
    const currentClose = candles[now].c;
    const nearKey = Math.abs(currentClose - primaryKey.price) <= 0.8 * lastAtr;
    let ltfShiftIdx = -1;
    if (ltfCandles && ltfCandles.length >= 16) {
      const ltfPiv = detectCausalPivots(ltfCandles, 3, 3, "wick", ltfCandles.length - 1);
      const ltfStruct = analyzeMarketStructure(ltfCandles, executionTf, ltfPiv, mkt.calibration.minMovePct * 0.5);
      if (ltfStruct.lastShift && ltfStruct.lastShift.direction === dir) {
        ltfShiftIdx = ltfStruct.lastShift.index;
      }
    }
    const variant = method === "STEM_LEAVES" ? dir === "BUY" ? "FIBO_STEM_LEAVES_BUY" : "FIBO_STEM_LEAVES_SELL" : dir === "BUY" ? "FIBO_TIES_NECK_BUY" : "FIBO_TIES_NECK_SELL";
    let status;
    let statusReason;
    if (ambiguousOverlap) {
      status = "UNCLEAR";
      statusReason = `Multiple custom Fib ratios (${overlappingMsnr.map((x) => x.kb.ratio).join(", ")}) overlap MSNR/OCL levels; primary KEY reversal ratio is UNRESOLVED in source.`;
    } else if (overlappingMsnr.length === 1 && nearKey && ltfShiftIdx >= 0) {
      status = "CONFIRMED";
      statusReason = `MSNR Fib (${method}) confluence at ${primaryKey.ratio} (${primaryKey.price.toFixed(mkt.decimals)}) with LTF structure shift.`;
    } else if (firstOverlap) {
      status = "AWAITING_CONFIRMATION";
      statusReason = `Fib ${primaryKey.ratio} aligns with ${firstOverlap.lvl.kind}; awaiting price return & LTF structure shift.`;
    } else {
      status = "FORMING";
      statusReason = `BOS structural swing mapped with 14-ratio MSNR Fib; awaiting MSNR/OCL confluence at KEY reversal area.`;
    }
    const drawings = [
      {
        id: `fib-grid-${method}-${originSwing.index}-${destSwing.index}`,
        strategyId: "STRAT_FIBO_STORYLINE",
        type: "FIB_GRID",
        category: "fib",
        label: `MSNR FIB (${method === "STEM_LEAVES" ? "Stem & Leaves" : "Ties-Neck"})`,
        purpose: "Exact 14-ratio Custom MSNR Fibonacci grid from Page 85",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: status === "CONFIRMED",
        anchors: [
          { index: originSwing.index, time: originSwing.time, price: originPrice },
          { index: destSwing.index, time: destSwing.time, price: destPrice }
        ],
        ratios: customRatios,
        colorRole: "gold"
      },
      {
        id: `fib-key-${method}-${originSwing.index}`,
        strategyId: "STRAT_FIBO_STORYLINE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: `KEY REVERSAL (${primaryKey.ratio})`,
        purpose: "MSNR Fib KEY Reversal Area (Order 1 planning)",
        timeframe,
        lifecycle: "FRESH_UNTOUCHED",
        confirmed: status === "CONFIRMED",
        anchors: [{ index: originSwing.index, time: originSwing.time, price: primaryKey.price }],
        colorRole: "pink"
      },
      {
        id: `fib-bos-${bos.index}`,
        strategyId: "STRAT_FIBO_STORYLINE",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: bos.kind,
        purpose: "Break of Structure cut by Fib Storyline",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: bos.index, time: bos.time, price: bos.brokenPrice }],
        colorRole: dir === "BUY" ? "buy" : "sell"
      }
    ];
    const checks = [
      {
        id: "fib-bos",
        label: "Structural swing origin -> destination across BOS",
        state: "pass",
        detail: `${method === "STEM_LEAVES" ? "Wick-to-wick" : "Meat-to-wick"} from ${originPrice.toFixed(mkt.decimals)} to ${destPrice.toFixed(mkt.decimals)} across BOS at bar ${bos.index}.`,
        governance: "CONFIRMED",
        pages: [78, 79, 80, 81, 82]
      },
      {
        id: "fib-preset",
        label: "Exact 14-ratio Custom MSNR Fibonacci preset",
        state: "pass",
        detail: "Using verified Page 85 ratios [0, 0.109, ..., 0.822, 1].",
        governance: "CONFIRMED",
        pages: [75, 85]
      },
      {
        id: "fib-conf",
        label: "KEY reversal ratio + MSNR/OCL confluence",
        state: ambiguousOverlap ? "unclear" : overlappingMsnr.length === 1 ? "pass" : "pending",
        detail: ambiguousOverlap ? `Ambiguity: multiple ratios overlap MSNR/OCL (${overlappingMsnr.map((x) => x.kb.ratio).join(", ")}).` : firstOverlap ? `Ratio ${primaryKey.ratio} overlaps ${firstOverlap.lvl.kind} at ${firstOverlap.lvl.price.toFixed(mkt.decimals)}.` : "No MSNR/OCL overlap inside 0.618\u20130.822 KEY zone.",
        governance: "UNRESOLVED",
        pages: [75, 79, 81]
      },
      {
        id: "fib-comp",
        label: "Compounding Order 2 preconditions (Order 1 BOS + LTF shift)",
        state: ltfShiftIdx >= 0 ? "pass" : "pending",
        detail: ltfShiftIdx >= 0 ? `LTF shift detected at ${executionTf} bar ${ltfShiftIdx} (planning info only).` : `No ${executionTf} shift detected yet for Order 2.`,
        governance: "CONFIRMED",
        pages: [83, 84]
      }
    ];
    out.push(
      buildSetupResult({
        symbol,
        strategyId: "STRAT_FIBO_STORYLINE",
        variant,
        direction: dir,
        primaryTimeframe: timeframe,
        executionTimeframe: executionTf,
        status,
        statusReason,
        explanation: `Fibo Storyline (${variant}) on ${symbol} ${timeframe}. Anchored from ${originPrice.toFixed(mkt.decimals)} to ${destPrice.toFixed(mkt.decimals)} using the Page 85 14-ratio MSNR Fib preset. KEY reversal level at ${primaryKey.price.toFixed(mkt.decimals)} (${primaryKey.ratio}).`,
        anchorKey: `${method}-${originSwing.index}-${destSwing.index}`,
        structuralPoints: [
          { role: method === "TIES_NECK" ? "MEAT ORIGIN" : "SWING ORIGIN", index: originSwing.index, time: originSwing.time, price: originPrice, confirmedAt: originSwing.confirmedAt, timeframe },
          { role: method === "TIES_NECK" ? "WICK DEST" : "SWING DEST", index: destSwing.index, time: destSwing.time, price: destPrice, confirmedAt: destSwing.confirmedAt, timeframe },
          { role: bos.kind, index: bos.index, time: bos.time, price: bos.brokenPrice, confirmedAt: bos.index, timeframe }
        ],
        trendlines: [],
        horizontalLevels: firstOverlap ? [
          {
            label: `KEY REVERSAL (${primaryKey.ratio})`,
            price: primaryKey.price,
            originIndex: firstOverlap.lvl.history.creationIndex,
            originTime: firstOverlap.lvl.history.creationTime,
            lifecycle: firstOverlap.lvl.history
          }
        ] : [],
        zones: [],
        confirmation: {
          confirmed: status === "CONFIRMED",
          index: ltfShiftIdx >= 0 ? ltfShiftIdx : null,
          time: ltfShiftIdx >= 0 && ltfCandles ? ltfCandles[ltfShiftIdx]?.t ?? null : null,
          price: primaryKey.price,
          rule: "Custom MSNR Fib confluence + LTF structure shift."
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: primaryKey.price,
          entryBasis: `Order 1 KEY reversal at ${primaryKey.ratio}; Order 2 compounding only after LTF shift (manual decision).`,
          stopLoss: null,
          stopBasis: "Manual input required (exact Fib Storyline SL/TP rules unresolved).",
          takeProfits: [],
          invalidationLevel: originPrice,
          invalidationRule: `Close beyond structural origin (${originPrice.toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for SL and TP. Fibo Circle / 45\xB0 tool excluded as discretionary aid."
        },
        checks,
        invalidationConditions: [`Close beyond structural origin (${originPrice.toFixed(mkt.decimals)}).`],
        drawings
      })
    );
    break;
  }
  return out;
}

// src/engine/strategies/h42h.ts
function evaluateH42hStrategy(symbol, mkt, h4Candles, h2Candles, viewedTf, executionTf, settings) {
  if (!h4Candles || h4Candles.length < 25 || !h2Candles || h2Candles.length < 20) return [];
  const h4Atr = atrSeries(h4Candles);
  const h2Atr = atrSeries(h2Candles);
  const h4Levels = detectMsnrAndOclLevels(h4Candles, h4Atr, mkt);
  const out = [];
  for (let i = Math.max(5, h4Candles.length - 30); i < h4Candles.length; i++) {
    const prev = h4Candles[i - 1];
    const curr = h4Candles[i];
    const a4 = h4Atr[i] || 1e-6;
    const isBullEngulf = prev.c < prev.o && curr.c > curr.o && curr.c > prev.h && curr.c - curr.o >= mkt.calibration.breakBodyAtr * a4;
    const isBearEngulf = prev.c > prev.o && curr.c < curr.o && curr.c < prev.l && curr.o - curr.c >= mkt.calibration.breakBodyAtr * a4;
    if (!isBullEngulf && !isBearEngulf) continue;
    const dir = isBullEngulf ? "BUY" : "SELL";
    const htfSnr = h4Levels.find(
      (l) => l.history.creationIndex < i && l.price >= Math.min(curr.l, prev.l) - 0.5 * a4 && l.price <= Math.max(curr.h, prev.h) + 0.5 * a4
    );
    if (!htfSnr) continue;
    const h4Time = curr.t;
    const h2Idx = h4Time !== void 0 ? h2Candles.findIndex((k) => (k.t ?? 0) >= h4Time) : Math.max(1, Math.min(h2Candles.length - 2, i * 2));
    if (h2Idx < 1 || h2Idx >= h2Candles.length - 1) continue;
    const gA = h2Candles[h2Idx - 1];
    const gB = h2Candles[h2Idx];
    const a2 = h2Atr[h2Idx] || 1e-6;
    const bodyGapTop = Math.max(gA.c, gB.o, Math.max(gA.o, gA.c));
    const bodyGapBot = Math.min(gA.c, gB.o, Math.min(gA.o, gA.c));
    const oclRefined = gB.o;
    const gapTop = Math.max(oclRefined + 0.15 * a2, bodyGapTop);
    const gapBot = Math.min(oclRefined - 0.15 * a2, bodyGapBot);
    if (gapTop - gapBot < mkt.calibration.gapMinAtr * a2 * 0.5) continue;
    let stage = "GAP_IDENTIFIED";
    let touchCount = 0;
    let firstTouch = null;
    let lastTouch = null;
    let breakIdx = null;
    let flipIdx = null;
    let retestIdx = null;
    const retestHistory = [];
    for (let k = h2Idx + 1; k < h2Candles.length; k++) {
      const b = h2Candles[k];
      const bt = b.t ?? null;
      if (dir === "BUY") {
        if (stage === "GAP_IDENTIFIED" || stage === "GAP_TOUCHED" || stage === "GAP_PENETRATED") {
          if (b.l <= gapTop && b.h >= gapBot) {
            touchCount++;
            if (!firstTouch) firstTouch = { index: k, time: bt };
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: b.l, role: "2H_GAP" });
            const wickedThrough = b.l < gapBot;
            const closedBeyond = b.c > gapTop;
            if (closedBeyond) {
              stage = "GAP_FLIPPED";
              breakIdx = k;
              flipIdx = k;
            } else if (wickedThrough) {
              stage = settings.h42hRequireBodyBreak ? "GAP_PENETRATED" : "GAP_BROKEN";
            } else {
              stage = "GAP_TOUCHED";
            }
          }
        } else if (stage === "GAP_BROKEN" || stage === "GAP_FLIPPED") {
          if (b.c < gapBot - 0.3 * a2) {
            stage = "GAP_PENETRATED";
            break;
          }
          if (b.l <= gapTop && b.c >= gapBot) {
            stage = "GAP_RETESTED";
            retestIdx = k;
            touchCount++;
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: oclRefined, role: "RBS_RETEST" });
          }
        }
      } else {
        if (stage === "GAP_IDENTIFIED" || stage === "GAP_TOUCHED" || stage === "GAP_PENETRATED") {
          if (b.h >= gapBot && b.l <= gapTop) {
            touchCount++;
            if (!firstTouch) firstTouch = { index: k, time: bt };
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: b.h, role: "2H_GAP" });
            const wickedThrough = b.h > gapTop;
            const closedBeyond = b.c < gapBot;
            if (closedBeyond) {
              stage = "GAP_FLIPPED";
              breakIdx = k;
              flipIdx = k;
            } else if (wickedThrough) {
              stage = settings.h42hRequireBodyBreak ? "GAP_PENETRATED" : "GAP_BROKEN";
            } else {
              stage = "GAP_TOUCHED";
            }
          }
        } else if (stage === "GAP_BROKEN" || stage === "GAP_FLIPPED") {
          if (b.c > gapTop + 0.3 * a2) {
            stage = "GAP_PENETRATED";
            break;
          }
          if (b.h >= gapBot && b.c <= gapTop) {
            stage = "GAP_RETESTED";
            retestIdx = k;
            touchCount++;
            lastTouch = { index: k, time: bt };
            retestHistory.push({ index: k, time: bt, price: oclRefined, role: "SBR_RETEST" });
          }
        }
      }
    }
    let status;
    let statusReason;
    if (stage === "GAP_RETESTED") {
      status = "CONFIRMED";
      statusReason = `H4 breakout + 2H gap flipped (${dir === "BUY" ? "RBS" : "SBR"}) and retested at refined OCL (bar ${retestIdx}).`;
    } else if (stage === "GAP_FLIPPED" || stage === "GAP_BROKEN") {
      status = "AWAITING_CONFIRMATION";
      statusReason = `2H Decision Level broken & flipped (${dir === "BUY" ? "RBS" : "SBR"}). Trade the retest at OCL (${oclRefined.toFixed(mkt.decimals)}), never the initial break.`;
    } else if (stage === "GAP_PENETRATED") {
      status = "AWAITING_CONFIRMATION";
      statusReason = `2H Decision Level only wick-penetrated (unresolved whether wick counts as confirmed flip).`;
    } else {
      status = "FORMING";
      statusReason = `H4 engulfing breakout and 2H Decision Gap identified (${stage}); waiting for break, flip, and retest.`;
    }
    const lifecycleState = stage === "GAP_FLIPPED" ? "FLIPPED_FRESH" : stage === "GAP_RETESTED" || stage === "GAP_TOUCHED" || stage === "GAP_PENETRATED" ? "TESTED_UNFRESH" : "FRESH_UNTOUCHED";
    const lifecycleHistory = {
      creationIndex: h2Idx,
      creationTime: h2Candles[h2Idx].t ?? null,
      originalRole: "2H_DECISION_GAP",
      currentRole: dir === "BUY" ? "RBS_OCL" : "SBR_OCL",
      lifecycle: lifecycleState,
      touchCount,
      firstTouch,
      lastTouch,
      breakTime: breakIdx !== null ? h2Candles[breakIdx].t ?? null : null,
      breakIndex: breakIdx,
      flipTime: flipIdx !== null ? h2Candles[flipIdx].t ?? null : null,
      flipIndex: flipIdx,
      retestHistory,
      invalidationReason: null
    };
    const sameH4 = viewedTf === "H4";
    const sameH2 = viewedTf === "H2";
    const drawings = [
      {
        id: `h42h-snr-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: "HTF SNR",
        purpose: "Qualifying higher-timeframe SnR level",
        timeframe: viewedTf,
        lifecycle: htfSnr.history.lifecycle,
        confirmed: true,
        anchors: [{ index: sameH4 ? htfSnr.history.creationIndex : 0, time: htfSnr.history.creationTime, price: htfSnr.price }],
        colorRole: "ink"
      },
      {
        id: `h42h-gap-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "ZONE",
        category: "zones",
        label: "2H DECISION GAP",
        purpose: `2H Open-Close Decision Level Gap (${stage})`,
        timeframe: viewedTf,
        lifecycle: lifecycleState,
        confirmed: stage === "GAP_FLIPPED" || stage === "GAP_RETESTED",
        top: gapTop,
        bottom: gapBot,
        anchors: [
          { index: sameH2 ? h2Idx : sameH4 ? i : 0, time: gB.t ?? null, price: gapTop },
          { index: h2Candles.length - 1, time: h2Candles[h2Candles.length - 1].t ?? null, price: gapBot }
        ],
        colorRole: dir === "BUY" ? "buy" : "sell"
      },
      {
        id: `h42h-ocl-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: `OCL (${dir === "BUY" ? "RBS" : "SBR"})`,
        purpose: "Refined OCL entry level inside 2H Decision Gap",
        timeframe: viewedTf,
        lifecycle: lifecycleState,
        confirmed: stage === "GAP_RETESTED",
        anchors: [{ index: sameH2 ? h2Idx : 0, time: gB.t ?? null, price: oclRefined }],
        colorRole: "pink"
      }
    ];
    if (sameH4) {
      drawings.push({
        id: `h42h-bo-${i}`,
        strategyId: "STRAT_H4_2H_DECISION",
        type: "CANDLE_HIGHLIGHT",
        category: "confirmation",
        label: "H4 BREAKOUT",
        purpose: "H4 engulfing breakout candle at HTF SnR",
        timeframe: "H4",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: i, time: curr.t ?? null, price: curr.c }],
        colorRole: dir === "BUY" ? "buy" : "sell"
      });
    }
    const checks = [
      {
        id: "h42h-snr",
        label: "HTF SnR + H4 engulfing breakout",
        state: "pass",
        detail: `H4 engulfing at bar ${i} through SnR ${htfSnr.price.toFixed(mkt.decimals)}.`,
        governance: "CONFIRMED",
        pages: [24, 25]
      },
      {
        id: "h42h-gap",
        label: "2H Decision Gap identified",
        state: "pass",
        detail: `Gap [${gapBot.toFixed(mkt.decimals)}, ${gapTop.toFixed(mkt.decimals)}], stage: ${stage}.`,
        governance: "CONFIRMED",
        pages: [20, 23, 25]
      },
      {
        id: "h42h-flip",
        label: `Polarity flip (${dir === "BUY" ? "RBS" : "SBR"})`,
        state: stage === "GAP_FLIPPED" || stage === "GAP_RETESTED" ? "pass" : stage === "GAP_PENETRATED" ? "unclear" : "pending",
        detail: stage === "GAP_PENETRATED" ? "Wick penetrated gap only. Exact wick-vs-close requirement is UNRESOLVED." : stage === "GAP_FLIPPED" || stage === "GAP_RETESTED" ? `Flipped to ${dir === "BUY" ? "RBS" : "SBR"} at bar ${flipIdx}.` : "Awaiting break of 2H decision gap.",
        governance: "UNRESOLVED",
        pages: [21, 22, 23]
      },
      {
        id: "h42h-retest",
        label: "Retest at refined 2H OCL (never trade initial break)",
        state: stage === "GAP_RETESTED" ? "pass" : "pending",
        detail: stage === "GAP_RETESTED" ? `Retested OCL ${oclRefined.toFixed(mkt.decimals)} at bar ${retestIdx}.` : `Waiting for price to retest OCL ${oclRefined.toFixed(mkt.decimals)}.`,
        governance: "CONFIRMED",
        pages: [23, 25]
      }
    ];
    out.push(
      buildSetupResult({
        symbol,
        strategyId: "STRAT_H4_2H_DECISION",
        variant: dir === "BUY" ? "H4_2H_BUY" : "H4_2H_SELL",
        direction: dir,
        primaryTimeframe: "H4",
        executionTimeframe: executionTf,
        status,
        statusReason,
        explanation: `H4 + 2H Decision Level (${dir}) on ${symbol}. H4 engulfing breakout occurred at ${htfSnr.price.toFixed(mkt.decimals)}; 2H gap [${gapBot.toFixed(mkt.decimals)}\u2013${gapTop.toFixed(mkt.decimals)}] is currently ${stage} with refined OCL at ${oclRefined.toFixed(mkt.decimals)}.`,
        anchorKey: `${i}-${h2Idx}-${dir}`,
        structuralPoints: [
          { role: "H4 Breakout", index: i, time: curr.t ?? null, price: curr.c, confirmedAt: i, timeframe: "H4" },
          { role: "2H OCL", index: h2Idx, time: gB.t ?? null, price: oclRefined, confirmedAt: h2Idx, timeframe: "H2" }
        ],
        trendlines: [],
        horizontalLevels: [
          {
            label: "Refined 2H OCL",
            price: oclRefined,
            originIndex: h2Idx,
            originTime: gB.t ?? null,
            lifecycle: lifecycleHistory
          }
        ],
        zones: [
          {
            label: `2H Decision Gap (${stage})`,
            top: gapTop,
            bottom: gapBot,
            startIndex: h2Idx,
            endIndex: null,
            lifecycle: lifecycleHistory
          }
        ],
        confirmation: {
          confirmed: stage === "GAP_RETESTED",
          index: retestIdx,
          time: retestIdx !== null ? h2Candles[retestIdx]?.t ?? null : null,
          price: retestIdx !== null ? oclRefined : null,
          rule: "2H Decision Gap break/flip + OCL retest (trade the retest, never the initial break, p. 23)."
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: oclRefined,
          entryBasis: "Refined 2H OCL inside flipped decision gap.",
          stopLoss: null,
          stopBasis: "Manual input required (exact SL placement beyond gap extreme not verified).",
          takeProfits: [],
          invalidationLevel: dir === "BUY" ? gapBot : gapTop,
          invalidationRule: `Close beyond 2H Decision Gap (${(dir === "BUY" ? gapBot : gapTop).toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for SL and TP."
        },
        checks,
        invalidationConditions: ["2H body close breaking completely back through the flipped Decision Gap."],
        drawings
      })
    );
    break;
  }
  return out;
}

// src/engine/strategies/londonKillzone.ts
function evaluateLondonKillzoneStrategy(symbol, mkt, h4Candles, m15Candles, viewedTf, evalEpochSec) {
  if (!m15Candles || m15Candles.length < 30 || !h4Candles || h4Candles.length < 15) return [];
  const hasTimes = m15Candles.some((c) => c.t !== void 0);
  if (!hasTimes) {
    return [
      buildSetupResult({
        symbol,
        strategyId: "STRAT_LONDON_KILLZONE",
        variant: "LKZ_UNCLEAR",
        direction: "BUY",
        primaryTimeframe: "H4",
        executionTimeframe: "M15",
        status: "UNCLEAR",
        statusReason: "London Killzone requires timestamped 15M candles for timezone-aware session windows.",
        explanation: "Timestamps are absent (such as on a static screenshot), so Asian session boundaries and 08:00\u201310:00 Europe/London cannot be verified.",
        anchorKey: "NO_TIME",
        structuralPoints: [],
        trendlines: [],
        horizontalLevels: [],
        zones: [],
        confirmation: { confirmed: false, index: null, time: null, price: null, rule: "08:00\u201310:00 Europe/London + 15M line-chart break." },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: null,
          entryBasis: "Unresolved Black Entry Line anchor.",
          stopLoss: null,
          stopBasis: "Manual input required.",
          takeProfits: [],
          invalidationLevel: null,
          invalidationRule: "Missing timestamps.",
          riskReward: null,
          note: "Manual input required."
        },
        checks: [
          {
            id: "lkz-time",
            label: "Timestamped candles for Europe/London DST sessions",
            state: "unclear",
            detail: "Feed has no candle timestamps.",
            governance: "CONFIRMED",
            pages: [65, 86]
          }
        ],
        invalidationConditions: ["Timestamped market data required."],
        drawings: []
      })
    ];
  }
  const asia = extractAsianRange(m15Candles, evalEpochSec);
  if (!asia) return [];
  const h4Atr = atrSeries(h4Candles);
  const h4Levels = detectMsnrAndOclLevels(h4Candles, h4Atr, mkt);
  const m15Atr = atrSeries(m15Candles);
  const lastM15Atr = m15Atr[m15Atr.length - 1] || 1e-6;
  const inLondonWindow = isLondonKillzone(evalEpochSec);
  const londonClock = getLocalParts(evalEpochSec, "Europe/London").isoFormatted;
  const out = [];
  for (const dir of ["BUY", "SELL"]) {
    const sweptLevel = dir === "BUY" ? asia.low : asia.high;
    let sweepIdx = -1;
    let tapIdx = -1;
    let confirmIdx = -1;
    let sweepExtreme = sweptLevel;
    for (let k = asia.endIndex + 1; k < m15Candles.length; k++) {
      const bar = m15Candles[k];
      if (dir === "BUY") {
        if (bar.l < sweptLevel) {
          sweepExtreme = Math.min(sweepExtreme, bar.l);
          if (bar.c >= sweptLevel) {
            sweepIdx = k;
            tapIdx = k;
            break;
          }
        }
      } else {
        if (bar.h > sweptLevel) {
          sweepExtreme = Math.max(sweepExtreme, bar.h);
          if (bar.c <= sweptLevel) {
            sweepIdx = k;
            tapIdx = k;
            break;
          }
        }
      }
    }
    if (sweepIdx < 0) continue;
    const h4Key = h4Levels.find(
      (l) => l.direction === dir && Math.abs(l.price - sweepExtreme) <= 1.2 * (h4Atr[h4Atr.length - 1] || lastM15Atr)
    );
    for (let k = sweepIdx + 1; k < m15Candles.length; k++) {
      const t = m15Candles[k].t;
      if (t !== void 0 && !isLondonKillzone(t)) continue;
      const prevClose = m15Candles[k - 1].c;
      const currClose = m15Candles[k].c;
      const broke = dir === "BUY" ? currClose > m15Candles[sweepIdx].h && currClose > prevClose : currClose < m15Candles[sweepIdx].l && currClose < prevClose;
      if (broke) {
        confirmIdx = k;
        break;
      }
    }
    const same15 = viewedTf === "M15";
    const status = confirmIdx >= 0 && h4Key ? "CONFIRMED" : confirmIdx >= 0 || sweepIdx >= 0 ? "AWAITING_CONFIRMATION" : "FORMING";
    const statusReason = status === "CONFIRMED" ? `Asian ${dir === "BUY" ? "Low" : "High"} Turtle Soup sweep into 4H Key Level + 15M line-chart break inside 08:00\u201310:00 Europe/London.` : !h4Key ? `Asian ${dir === "BUY" ? "Low" : "High"} swept at bar ${sweepIdx}, but no aligned 4H Key Level confirmed nearby.` : `Asian liquidity swept into 4H Key Level; awaiting 15M line-chart close break inside 08:00\u201310:00 Europe/London.`;
    const asiaLifecycle = {
      creationIndex: asia.endIndex,
      creationTime: m15Candles[asia.endIndex]?.t ?? null,
      originalRole: dir === "BUY" ? "ASIA_LOW" : "ASIA_HIGH",
      currentRole: "SWEPT_TURTLE_SOUP",
      lifecycle: "TESTED_UNFRESH",
      touchCount: 1,
      firstTouch: { index: sweepIdx, time: m15Candles[sweepIdx].t ?? null },
      lastTouch: { index: sweepIdx, time: m15Candles[sweepIdx].t ?? null },
      breakTime: null,
      breakIndex: null,
      flipTime: null,
      flipIndex: null,
      retestHistory: [{ index: sweepIdx, time: m15Candles[sweepIdx].t ?? null, price: sweepExtreme, role: "TURTLE_SOUP" }],
      invalidationReason: null
    };
    const drawings = [
      {
        id: `lkz-asia-${asia.dayKey}-${dir}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "SESSION_RANGE",
        category: "sessions",
        label: `ASIA RANGE (${asia.dayKey})`,
        purpose: "Asian Session High/Low liquidity bounds (00:00\u201306:00 Europe/London)",
        timeframe: viewedTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        top: asia.high,
        bottom: asia.low,
        anchors: [
          { index: same15 ? asia.startIndex : 0, time: m15Candles[asia.startIndex]?.t ?? null, price: asia.high },
          { index: same15 ? asia.endIndex : 1, time: m15Candles[asia.endIndex]?.t ?? null, price: asia.low }
        ],
        colorRole: "teal"
      },
      {
        id: `lkz-sweep-lvl-${dir}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: dir === "BUY" ? "ASIA LOW" : "ASIA HIGH",
        purpose: `Swept Asian liquidity pool`,
        timeframe: viewedTf,
        lifecycle: "TESTED_UNFRESH",
        confirmed: true,
        anchors: [{ index: same15 ? asia.startIndex : 0, time: m15Candles[asia.startIndex]?.t ?? null, price: sweptLevel }],
        colorRole: dir === "BUY" ? "buy" : "sell"
      }
    ];
    if (h4Key) {
      drawings.push({
        id: `lkz-4h-${h4Key.id}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: "4H KEY LEVEL",
        purpose: "Higher-timeframe 4H OB/Rejection Key Level",
        timeframe: viewedTf,
        lifecycle: h4Key.history.lifecycle,
        confirmed: true,
        anchors: [{ index: 0, time: h4Key.history.creationTime, price: h4Key.price }],
        colorRole: "pink"
      });
    }
    if (same15 && tapIdx >= 0) {
      drawings.push({
        id: `lkz-tap-${tapIdx}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: "TURTLE SOUP / 15M TAP",
        purpose: "Liquidity sweep & tap candle",
        timeframe: "M15",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: tapIdx, time: m15Candles[tapIdx].t ?? null, price: sweepExtreme }],
        colorRole: "gold"
      });
    }
    if (same15 && confirmIdx >= 0) {
      drawings.push({
        id: `lkz-conf-${confirmIdx}`,
        strategyId: "STRAT_LONDON_KILLZONE",
        type: "CANDLE_HIGHLIGHT",
        category: "confirmation",
        label: "15M LINE BREAK CONFIRM",
        purpose: "15M line-chart close break inside London Killzone",
        timeframe: "M15",
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: confirmIdx, time: m15Candles[confirmIdx].t ?? null, price: m15Candles[confirmIdx].c }],
        colorRole: dir === "BUY" ? "buy" : "sell"
      });
    }
    const fxRisk = mkt.assetClass === "FOREX" && mkt.calibration.fxRiskPips;
    const checks = [
      {
        id: "lkz-window",
        label: "London Killzone (08:00\u201310:00 Europe/London, DST-aware)",
        state: inLondonWindow || confirmIdx >= 0 ? "pass" : "pending",
        detail: `Current London time: ${londonClock}. Window active: ${inLondonWindow ? "YES" : "NO"}.`,
        governance: "CONFIRMED",
        pages: [65, 86]
      },
      {
        id: "lkz-asia",
        label: `Asian ${dir === "BUY" ? "Low" : "High"} Turtle Soup sweep`,
        state: "pass",
        detail: `Swept ${sweptLevel.toFixed(mkt.decimals)} to ${sweepExtreme.toFixed(mkt.decimals)} at 15M bar ${sweepIdx}.`,
        governance: "CONFIRMED",
        pages: [65, 68, 86]
      },
      {
        id: "lkz-4h",
        label: "4H Key Level confluence",
        state: h4Key ? "pass" : "pending",
        detail: h4Key ? `4H ${h4Key.kind} at ${h4Key.price.toFixed(mkt.decimals)} aligns with sweep.` : "No nearby 4H MSNR/OCL Key Level found at sweep price.",
        governance: "CONFIRMED",
        pages: [86, 87]
      },
      {
        id: "lkz-15m",
        label: "15M line-chart close break inside Killzone",
        state: confirmIdx >= 0 ? "pass" : "pending",
        detail: confirmIdx >= 0 ? `Confirmed at 15M bar ${confirmIdx} (${m15Candles[confirmIdx].c.toFixed(mkt.decimals)}).` : "Awaiting 15M close break inside 08:00\u201310:00 Europe/London.",
        governance: "CONFIRMED",
        pages: [86, 87]
      },
      {
        id: "lkz-blackline",
        label: "Black Entry Line anchor",
        state: "unclear",
        detail: "Exact anchor rule for Black Entry Line remains UNRESOLVED in source.",
        governance: "UNRESOLVED",
        pages: [86, 87]
      }
    ];
    out.push(
      buildSetupResult({
        symbol,
        strategyId: "STRAT_LONDON_KILLZONE",
        variant: dir === "BUY" ? "LKZ_BUY" : "LKZ_SELL",
        direction: dir,
        primaryTimeframe: "H4",
        executionTimeframe: "M15",
        status,
        statusReason,
        explanation: `London Killzone (${dir}) on ${symbol}. Asian Range [${asia.low.toFixed(mkt.decimals)}\u2013${asia.high.toFixed(mkt.decimals)}] swept at ${sweepExtreme.toFixed(mkt.decimals)}. ${fxRisk ? `FX 5\u201310 pip reference applies (${fxRisk[0]}\u2013${fxRisk[1]} pips).` : `Forex 5\u201310 pip rule is NOT applied to ${mkt.assetClass}.`}`,
        anchorKey: `${asia.dayKey}-${dir}-${sweepIdx}`,
        structuralPoints: [
          { role: "Turtle Soup Sweep", index: sweepIdx, time: m15Candles[sweepIdx].t ?? null, price: sweepExtreme, confirmedAt: sweepIdx, timeframe: "M15" },
          ...confirmIdx >= 0 ? [{ role: "15M Line Break", index: confirmIdx, time: m15Candles[confirmIdx].t ?? null, price: m15Candles[confirmIdx].c, confirmedAt: confirmIdx, timeframe: "M15" }] : []
        ],
        trendlines: [],
        horizontalLevels: [
          { label: dir === "BUY" ? "Asia Low" : "Asia High", price: sweptLevel, originIndex: asia.endIndex, originTime: m15Candles[asia.endIndex]?.t ?? null, lifecycle: asiaLifecycle },
          ...h4Key ? [{ label: "4H Key Level", price: h4Key.price, originIndex: h4Key.history.creationIndex, originTime: h4Key.history.creationTime, lifecycle: h4Key.history }] : []
        ],
        zones: [
          {
            label: `Asia Range (${asia.dayKey})`,
            top: asia.high,
            bottom: asia.low,
            startIndex: asia.startIndex,
            endIndex: asia.endIndex,
            lifecycle: asiaLifecycle
          }
        ],
        confirmation: {
          confirmed: status === "CONFIRMED",
          index: confirmIdx >= 0 ? confirmIdx : null,
          time: confirmIdx >= 0 ? m15Candles[confirmIdx].t ?? null : null,
          price: confirmIdx >= 0 ? m15Candles[confirmIdx].c : null,
          rule: "15M line-chart close break inside 08:00\u201310:00 Europe/London."
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: null,
          entryBasis: "Black Entry Line anchor is UNRESOLVED in source.",
          stopLoss: null,
          stopBasis: fxRisk ? `Manual input required (source notes 5\u201310 pips for FX, exact anchor unresolved).` : `Manual input required (FX pip rule not applicable to ${mkt.id}).`,
          takeProfits: [],
          invalidationLevel: sweepExtreme,
          invalidationRule: `Close beyond Turtle Soup extreme (${sweepExtreme.toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for Black Entry Line, SL and TP."
        },
        checks,
        invalidationConditions: [`Price closes beyond the Turtle Soup sweep extreme (${sweepExtreme.toFixed(mkt.decimals)}).`],
        drawings
      })
    );
  }
  return out;
}

// src/engine/strategies/masterConfluence.ts
function evaluateMasterConfluence(symbol, mkt, frames, viewedTf, evalEpochSec, settings) {
  const h1 = frames.h1;
  const ltf = frames.m5 && frames.m5.length >= 25 ? frames.m5 : frames.m15 && frames.m15.length >= 25 ? frames.m15 : frames.m1;
  const ltfTf = frames.m5 && frames.m5.length >= 25 ? "M5" : frames.m15 && frames.m15.length >= 25 ? "M15" : "M1";
  if (!h1 || h1.length < 25 || !ltf || ltf.length < 25) return [];
  const h1Atr = atrSeries(h1);
  const h1Levels = detectMsnrAndOclLevels(h1, h1Atr, mkt);
  const ltfAtr = atrSeries(ltf);
  const ltfPivots = detectCausalPivots(ltf, 3, 3, "wick", ltf.length - 1);
  const ltfStruct = analyzeMarketStructure(ltf, ltfTf, ltfPivots, mkt.calibration.minMovePct * 0.4);
  const { sweeps } = detectLiquiditySweeps(ltf, ltfPivots, frames.d1, ltfAtr, 30);
  const ltfLevels = detectMsnrAndOclLevels(ltf, ltfAtr, mkt);
  const ltfLines = projectLineChartTrendlines(ltf, ltfPivots, ltfAtr, mkt.calibration.touchAtr, true);
  const kz = evalEpochSec !== null ? nyKillzone(evalEpochSec) : null;
  const qt = evalEpochSec !== null ? quarterlyWindow(evalEpochSec, settings.nyCrtTimezone === "Africa/Lagos" ? "Africa/Lagos" : "America/New_York") : null;
  const out = [];
  const priceNow = ltf[ltf.length - 1].c;
  const a1 = h1Atr[h1Atr.length - 1] || 1e-6;
  for (const dir of ["BUY", "SELL"]) {
    const h1Poi = h1Levels.filter((l) => l.direction === dir && Math.abs(l.price - priceNow) <= 3.5 * a1).sort((a, b) => Math.abs(a.price - priceNow) - Math.abs(b.price - priceNow))[0];
    if (!h1Poi) continue;
    const sweep = sweeps.find((s) => s.direction === dir);
    const mss = [...ltfStruct.events].reverse().find((e) => e.direction === dir);
    const idmSwept = mss?.idmSwept ?? false;
    const tl = ltfLines.find((l) => l.side === (dir === "BUY" ? "SUPPORT_LINE" : "RESISTANCE_LINE") && l.brokenAt === null);
    const tlThird = tl && tl.touches.length >= 3;
    const keyOclOrSbr = ltfLevels.find(
      (l) => l.direction === dir && (dir === "BUY" ? l.kind === "OCL_RUN" || l.kind === "RBS" : l.kind === "SBR" || l.kind === "OCL_RUN") && Math.abs(l.price - h1Poi.price) <= 1.2 * a1
    );
    const checks = [
      {
        id: "master-h1poi",
        label: "H1 POI active",
        state: "pass",
        detail: `H1 ${h1Poi.kind} at ${h1Poi.price.toFixed(mkt.decimals)}.`,
        governance: "CONFIRMED",
        pages: [97, 98, 101]
      },
      {
        id: "master-session",
        label: "Active session / QT 90-minute band",
        state: kz === null ? "unclear" : kz !== "OUT_OF_SESSION" ? "pass" : "pending",
        detail: qt ? `${qt.bandLabel} (QT clock timezone unresolved in notes).` : "No timestamp available to evaluate session/QT window.",
        governance: "UNRESOLVED",
        pages: [69, 70, 98, 102]
      },
      {
        id: "master-sweep",
        label: "Liquidity sweep at POI",
        state: sweep ? "pass" : "pending",
        detail: sweep ? `${sweep.label} swept to ${sweep.extreme.toFixed(mkt.decimals)}.` : "No recent liquidity sweep detected.",
        governance: "CONFIRMED",
        pages: [97, 101]
      },
      {
        id: "master-idm",
        label: "IDM (Inducement) swept",
        state: idmSwept ? "pass" : "pending",
        detail: idmSwept && mss?.idmPrice ? `IDM swept at ${mss.idmPrice.toFixed(mkt.decimals)} prior to structure break.` : "No IDM sweep confirmed prior to break.",
        governance: "CONFIRMED",
        pages: [43, 44, 98, 102]
      },
      {
        id: "master-mss",
        label: `Lower-timeframe MSS (${ltfTf})`,
        state: mss ? "pass" : "pending",
        detail: mss ? `${mss.kind} at ${ltfTf} bar ${mss.index} (${mss.brokenPrice.toFixed(mkt.decimals)}).` : `Awaiting ${ltfTf} structure shift.`,
        governance: "CONFIRMED",
        pages: [98, 101, 102]
      },
      {
        id: "master-tl",
        label: "1-2-3 Trendline Key (3rd touch)",
        state: tlThird ? "pass" : "pending",
        detail: tlThird ? `3rd touch on ${ltfTf} trendline at bar ${tl.touches[2].index}.` : tl ? "Trendline 1-2 formed, awaiting 3rd touch." : `No ${ltfTf} 1-2-3 trendline aligned.`,
        governance: "CONFIRMED",
        pages: [99, 103]
      },
      {
        id: "master-key",
        label: dir === "BUY" ? "Key OCL (Buy)" : "Key SBR (Sell)",
        state: keyOclOrSbr ? "pass" : "pending",
        detail: keyOclOrSbr ? `${keyOclOrSbr.kind} at ${keyOclOrSbr.price.toFixed(mkt.decimals)}.` : `Awaiting refined ${dir === "BUY" ? "Key OCL" : "Key SBR"}.`,
        governance: "CONFIRMED",
        pages: [100, 102, 103, 104]
      }
    ];
    const mandatoryPassed = !!sweep && idmSwept && !!mss && !!tlThird && !!keyOclOrSbr && (kz === null || kz !== "OUT_OF_SESSION");
    const status = mandatoryPassed ? "CONFIRMED" : mss && (sweep || keyOclOrSbr) ? "AWAITING_CONFIRMATION" : "FORMING";
    const passedCount = checks.filter((c) => c.state === "pass").length;
    const statusReason = mandatoryPassed ? `Master Multi-Confluence (${dir}): all ${passedCount} mandatory stacked conditions passed.` : `Master Multi-Confluence (${dir}): ${passedCount} of ${checks.length} conditions met. Missing mandatory confluence components.`;
    const sameLtf = viewedTf === ltfTf;
    const drawings = [
      {
        id: `master-h1-${h1Poi.id}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "ZONE",
        category: "zones",
        label: "H1 POI",
        purpose: "Higher-timeframe H1 Point of Interest",
        timeframe: viewedTf,
        lifecycle: h1Poi.history.lifecycle,
        confirmed: true,
        top: Math.max(h1Poi.price, h1Poi.extreme),
        bottom: Math.min(h1Poi.price, h1Poi.extreme),
        anchors: [
          { index: 0, time: h1Poi.history.creationTime, price: Math.max(h1Poi.price, h1Poi.extreme) },
          { index: 1, time: null, price: Math.min(h1Poi.price, h1Poi.extreme) }
        ],
        colorRole: "teal"
      }
    ];
    if (keyOclOrSbr) {
      drawings.push({
        id: `master-key-${keyOclOrSbr.id}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: dir === "BUY" ? "KEY OCL" : "KEY SBR",
        purpose: `Master ${dir === "BUY" ? "Key OCL (p. 100)" : "Key SBR (pp. 102\u2013104)"}`,
        timeframe: viewedTf,
        lifecycle: keyOclOrSbr.history.lifecycle,
        confirmed: !!keyOclOrSbr,
        anchors: [{ index: sameLtf ? keyOclOrSbr.history.creationIndex : 0, time: keyOclOrSbr.history.creationTime, price: keyOclOrSbr.price }],
        colorRole: "pink"
      });
    }
    if (sameLtf && tl) {
      drawings.push({
        id: `master-tl-${tl.p1.index}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "EXTENDED_TRENDLINE",
        category: "trendlines",
        label: `${ltfTf} 1-2-3 TL KEY`,
        purpose: "Master confluence 1-2-3 trendline",
        timeframe: ltfTf,
        lifecycle: "ACTIVE",
        confirmed: !!tlThird,
        anchors: [tl.p1, tl.p2],
        slope: tl.slope,
        colorRole: "ink"
      });
    }
    if (sameLtf && mss) {
      drawings.push({
        id: `master-mss-${mss.index}`,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: mss.kind,
        purpose: `Lower-timeframe ${mss.kind}`,
        timeframe: ltfTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: mss.index, time: mss.time, price: mss.brokenPrice }],
        colorRole: dir === "BUY" ? "buy" : "sell"
      });
      if (mss.idmPrice !== null && mss.idmIndex !== null) {
        drawings.push({
          id: `master-idm-${mss.idmIndex}`,
          strategyId: "SYNTH_H1_M1M5_MASTER",
          type: "STRUCTURAL_POINT",
          category: "structure",
          label: "IDM",
          purpose: "Swept inducement level",
          timeframe: ltfTf,
          lifecycle: "TESTED_UNFRESH",
          confirmed: true,
          anchors: [{ index: mss.idmIndex, time: ltf[mss.idmIndex]?.t ?? null, price: mss.idmPrice }],
          colorRole: "gold"
        });
      }
    }
    out.push(
      buildSetupResult({
        symbol,
        strategyId: "SYNTH_H1_M1M5_MASTER",
        variant: dir === "BUY" ? "MASTER_BUY" : "MASTER_SELL",
        direction: dir,
        primaryTimeframe: "H1",
        executionTimeframe: ltfTf,
        status,
        statusReason,
        explanation: `Master Multi-Confluence (${dir}) synthesizing H1 POI (${h1Poi.price.toFixed(mkt.decimals)}), ${ltfTf} structure shift, IDM, 1-2-3 trendline and ${dir === "BUY" ? "Key OCL" : "Key SBR"}.`,
        anchorKey: `MASTER-${dir}-${h1Poi.history.creationIndex}`,
        structuralPoints: [
          ...mss ? [{ role: `${ltfTf} ${mss.kind}`, index: mss.index, time: mss.time, price: mss.brokenPrice, confirmedAt: mss.index, timeframe: ltfTf }] : [],
          ...mss?.idmPrice !== null && mss?.idmIndex !== void 0 && mss.idmIndex !== null ? [{ role: "IDM", index: mss.idmIndex, time: ltf[mss.idmIndex]?.t ?? null, price: mss.idmPrice, confirmedAt: mss.idmIndex, timeframe: ltfTf }] : []
        ],
        trendlines: tl ? [{ label: `${ltfTf} TL Key`, from: tl.p1, to: tl.p2, slope: tl.slope, touches: tl.touches.length, projectedNow: tl.priceAt(ltf.length - 1) }] : [],
        horizontalLevels: [
          { label: "H1 POI", price: h1Poi.price, originIndex: h1Poi.history.creationIndex, originTime: h1Poi.history.creationTime, lifecycle: h1Poi.history },
          ...keyOclOrSbr ? [{ label: dir === "BUY" ? "Key OCL" : "Key SBR", price: keyOclOrSbr.price, originIndex: keyOclOrSbr.history.creationIndex, originTime: keyOclOrSbr.history.creationTime, lifecycle: keyOclOrSbr.history }] : []
        ],
        zones: [
          {
            label: "H1 POI",
            top: Math.max(h1Poi.price, h1Poi.extreme),
            bottom: Math.min(h1Poi.price, h1Poi.extreme),
            startIndex: h1Poi.history.creationIndex,
            endIndex: null,
            lifecycle: h1Poi.history
          }
        ],
        confirmation: {
          confirmed: status === "CONFIRMED",
          index: mss?.index ?? null,
          time: mss?.time ?? null,
          price: keyOclOrSbr?.price ?? null,
          rule: "All stacked H1 POI + QT + sweep + IDM + LTF MSS + 1-2-3 TL + Key OCL/SBR conditions passed."
        },
        extension: null,
        planning: {
          planningStatus: "MANUAL_INPUT_REQUIRED",
          entry: keyOclOrSbr?.price ?? null,
          entryBasis: keyOclOrSbr ? `Refined ${dir === "BUY" ? "Key OCL" : "Key SBR"}.` : "Manual input required.",
          stopLoss: null,
          stopBasis: "Manual input required (multi-timeframe SL/TP sizing not standardized).",
          takeProfits: [],
          invalidationLevel: h1Poi.extreme,
          invalidationRule: `Break beyond H1 POI extreme (${h1Poi.extreme.toFixed(mkt.decimals)}).`,
          riskReward: null,
          note: "Manual input required for SL and TP."
        },
        checks,
        invalidationConditions: [`Close beyond H1 POI extreme (${h1Poi.extreme.toFixed(mkt.decimals)}).`],
        drawings
      })
    );
  }
  return out;
}

// src/engine/strategies/trendline123.ts
function evaluateTrendline123Strategy(symbol, mkt, candles, timeframe, executionTf, settings) {
  if (!candles || candles.length < 30) return [];
  const n = candles.length;
  const now = n - 1;
  const atr = atrSeries(candles);
  const lastAtr = atr[now] || 1e-6;
  const touchAtr = settings.tlTouchAtr ?? mkt.calibration.touchAtr;
  const pivots2 = detectCausalPivots(candles, 3, 3, "close", now);
  const lines = projectLineChartTrendlines(candles, pivots2, atr, touchAtr, true);
  const msnrLevels = detectMsnrAndOclLevels(candles, atr, mkt);
  const results = [];
  const bestPerDir = { BUY: null, SELL: null };
  for (const tl of lines) {
    const dir = tl.side === "SUPPORT_LINE" ? "BUY" : "SELL";
    if (bestPerDir[dir]) continue;
    const projNow = tl.priceAt(now);
    const distAtr = Math.abs(candles[now].c - projNow) / lastAtr;
    if (distAtr > 6 && tl.touches.length < 3) continue;
    const p1 = tl.p1;
    const p2 = tl.p2;
    const p3 = tl.touches.length >= 3 ? tl.touches[2] : null;
    let pointC = null;
    if (p3) {
      for (let k = p3.index + 1; k < n; k++) {
        const confirm = dir === "BUY" ? candles[k].c > candles[p3.index].h && candles[k].c > tl.priceAt(k) : candles[k].c < candles[p3.index].l && candles[k].c < tl.priceAt(k);
        if (confirm) {
          pointC = { index: k, time: candles[k].t ?? null, price: candles[k].c };
          break;
        }
      }
    }
    const refPrice = p3 ? p3.price : projNow;
    const confluenceLevel = msnrLevels.find(
      (l) => l.direction === dir && Math.abs(l.price - refPrice) <= 0.65 * lastAtr
    );
    const secondarySlLine = lines.find(
      (other) => other !== tl && other.side === tl.side && (dir === "BUY" ? other.priceAt(now) < projNow : other.priceAt(now) > projNow)
    );
    const angleRatio = (p2.price - p1.price) / Math.max(1e-9, lastAtr * (p2.index - p1.index));
    const keyNum = Math.min(6, Math.max(1, Math.round(Math.abs(angleRatio) * 6) + 1));
    const variant = confluenceLevel ? "TL123_HTF_OCL_RBS_SBR" : pointC && settings.requirePointC ? "TL123_POINT_C_CONFIRM" : dir === "BUY" ? `TL123_BULL_KEY_${keyNum}` : `TL123_BEAR_KEY_${keyNum}`;
    let status;
    let statusReason;
    if (tl.brokenAt !== null) {
      status = "INVALIDATED";
      statusReason = `Line-chart trendline broken by close at bar ${tl.brokenAt}.`;
    } else if (!p3) {
      status = "FORMING";
      statusReason = `Points 1 and 2 anchored on line chart; awaiting third interaction (Point 3) with projected trendline.`;
    } else if (settings.requirePointC && !pointC) {
      status = "AWAITING_CONFIRMATION";
      statusReason = `Third touch (Point 3) detected at bar ${p3.index}; awaiting Point C confirmation close.`;
    } else {
      status = "CONFIRMED";
      statusReason = pointC ? `Trendline 1-2-3 confirmed with Point 3 (bar ${p3.index}) and Point C close (bar ${pointC.index}).` : `Third touch (Point 3) reached on line-chart projected trendline at bar ${p3.index}.`;
    }
    const checks = [
      {
        id: "tl-12",
        label: "Point 1 & Point 2 anchored on line chart",
        state: "pass",
        detail: `Anchors at bar ${p1.index} (${p1.price.toFixed(mkt.decimals)}) and bar ${p2.index} (${p2.price.toFixed(mkt.decimals)}).`,
        governance: "CONFIRMED",
        pages: [45, 57]
      },
      {
        id: "tl-3",
        label: "Point 3 (third interaction)",
        state: tl.brokenAt !== null ? "fail" : p3 ? "pass" : "pending",
        detail: p3 ? `Touch 3 occurred at bar ${p3.index} (${p3.price.toFixed(mkt.decimals)}).` : `Projected trendline currently at ${projNow.toFixed(mkt.decimals)} (${distAtr.toFixed(2)} ATR away).`,
        governance: "CONFIRMED",
        pages: [45, 57]
      },
      {
        id: "tl-c",
        label: settings.requirePointC ? "Point C confirmation close (required)" : "Point C confirmation close (optional)",
        state: pointC ? "pass" : settings.requirePointC ? "pending" : "unclear",
        detail: pointC ? `Close confirmed at bar ${pointC.index} (${pointC.price.toFixed(mkt.decimals)}).` : "Whether Point C is mandatory across all variants is UNRESOLVED (configurable).",
        governance: "UNRESOLVED",
        pages: [134, 135]
      },
      {
        id: "tl-conf",
        label: "OCL / RBS / SBR confluence",
        state: confluenceLevel ? "pass" : "unclear",
        detail: confluenceLevel ? `Aligned with ${confluenceLevel.kind} at ${confluenceLevel.price.toFixed(mkt.decimals)}.` : "No overlapping OCL/RBS/SBR level within 0.65 ATR (not required for basic 1-2-3 keys).",
        governance: "CONFIRMED",
        pages: [28, 58, 61]
      }
    ];
    const drawings = [
      {
        id: `tl123-line-${p1.index}-${p2.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "EXTENDED_TRENDLINE",
        category: "trendlines",
        label: "TL KEY (1-2-3)",
        purpose: "Bar-index projected line-chart trendline from Point 1 to Point 2",
        timeframe,
        lifecycle: tl.brokenAt !== null ? "INVALIDATED_BROKEN" : "ACTIVE",
        confirmed: !!p3,
        anchors: [p1, p2],
        slope: tl.slope,
        colorRole: "ink"
      },
      {
        id: `tl123-p1-${p1.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: "1",
        purpose: "Trendline Anchor 1 (Line Chart)",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [p1],
        colorRole: dir === "BUY" ? "buy" : "sell"
      },
      {
        id: `tl123-p2-${p2.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: "2",
        purpose: "Trendline Anchor 2 (Line Chart)",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [p2],
        colorRole: dir === "BUY" ? "buy" : "sell"
      }
    ];
    if (p3) {
      drawings.push({
        id: `tl123-p3-${p3.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "STRUCTURAL_POINT",
        category: "confirmation",
        label: "3 (ENTRY 3)",
        purpose: "Third touch interaction on 1-2-3 trendline",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [p3],
        colorRole: "pink"
      });
    }
    if (pointC) {
      drawings.push({
        id: `tl123-pc-${pointC.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "CANDLE_HIGHLIGHT",
        category: "confirmation",
        label: "C",
        purpose: "Point C confirmation candle close",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [pointC],
        colorRole: dir === "BUY" ? "buy" : "sell"
      });
    }
    if (confluenceLevel) {
      drawings.push({
        id: `tl123-lvl-${confluenceLevel.id}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: confluenceLevel.kind === "OCL_RUN" ? "OCL" : confluenceLevel.kind,
        purpose: "Confluence OCL/RBS/SBR level at 3rd touch",
        timeframe,
        lifecycle: confluenceLevel.history.lifecycle,
        confirmed: true,
        anchors: [{ index: confluenceLevel.history.creationIndex, time: confluenceLevel.history.creationTime, price: confluenceLevel.price }],
        colorRole: "pink"
      });
    }
    if (secondarySlLine) {
      drawings.push({
        id: `tl123-sl-line-${secondarySlLine.p1.index}`,
        strategyId: "STRAT_TRENDLINE_123",
        type: "EXTENDED_TRENDLINE",
        category: "planning",
        label: "SL TRENDLINE",
        purpose: "Secondary trendline SL reference (p. 61)",
        timeframe,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [secondarySlLine.p1, secondarySlLine.p2],
        slope: secondarySlLine.slope,
        colorRole: "sell",
        style: "dashed"
      });
    }
    const slRef = secondarySlLine ? secondarySlLine.priceAt(now) : null;
    const setup = buildSetupResult({
      symbol,
      strategyId: "STRAT_TRENDLINE_123",
      variant,
      direction: dir,
      primaryTimeframe: timeframe,
      executionTimeframe: executionTf,
      status,
      statusReason,
      explanation: `Trendline 1-2-3 (${variant}) on ${symbol} ${timeframe}. Point 1 (${p1.price.toFixed(mkt.decimals)}) and Point 2 (${p2.price.toFixed(mkt.decimals)}) define the line-chart trendline${p3 ? `; Point 3 touched at ${p3.price.toFixed(mkt.decimals)}` : ""}${confluenceLevel ? ` with ${confluenceLevel.kind} confluence` : ""}.`,
      anchorKey: `${p1.index}-${p2.index}-${variant}`,
      structuralPoints: [
        { role: "Point 1", index: p1.index, time: p1.time, price: p1.price, confirmedAt: p1.index + 3, timeframe },
        { role: "Point 2", index: p2.index, time: p2.time, price: p2.price, confirmedAt: p2.index + 3, timeframe },
        ...p3 ? [{ role: "Point 3", index: p3.index, time: p3.time, price: p3.price, confirmedAt: p3.index, timeframe }] : [],
        ...pointC ? [{ role: "Point C", index: pointC.index, time: pointC.time, price: pointC.price, confirmedAt: pointC.index, timeframe }] : []
      ],
      trendlines: [
        {
          label: "TL KEY (1-2-3)",
          from: p1,
          to: p2,
          slope: tl.slope,
          touches: tl.touches.length,
          projectedNow: projNow
        }
      ],
      horizontalLevels: confluenceLevel ? [
        {
          label: confluenceLevel.kind,
          price: confluenceLevel.price,
          originIndex: confluenceLevel.history.creationIndex,
          originTime: confluenceLevel.history.creationTime,
          lifecycle: confluenceLevel.history
        }
      ] : [],
      zones: [],
      confirmation: {
        confirmed: status === "CONFIRMED",
        index: pointC?.index ?? p3?.index ?? null,
        time: pointC?.time ?? p3?.time ?? null,
        price: pointC?.price ?? p3?.price ?? null,
        rule: settings.requirePointC ? "Point 3 touch + Point C confirmation close." : "Point 3 touch on projected line-chart trendline."
      },
      extension: null,
      planning: {
        planningStatus: slRef !== null ? "PARTIAL_MANUAL_REQUIRED" : "MANUAL_INPUT_REQUIRED",
        entry: p3 ? p3.price : projNow,
        entryBasis: p3 ? "Point 3 interaction / projected line level." : "Projected trendline level.",
        stopLoss: slRef,
        stopBasis: slRef !== null ? "Secondary SL trendline reference (p. 61)." : "Manual input required (touch tolerance & SL unresolved).",
        takeProfits: [],
        invalidationLevel: tl.priceAt(now),
        invalidationRule: "Line-chart close violating the projected 1-2-3 trendline.",
        riskReward: null,
        note: "Manual input required for TP (and SL if no secondary trendline is present)."
      },
      checks,
      invalidationConditions: [
        "Candle close cleanly beyond the projected 1-2-3 trendline invalidates the setup.",
        "Exact touch tolerance & Point C requirement remain configurable until verified."
      ],
      drawings
    });
    bestPerDir[dir] = setup;
    results.push(setup);
  }
  return results;
}

// src/engine/types.ts
var DEFAULT_ENGINE_SETTINGS = {
  apaAnchor: "wick",
  pivotLeft: 5,
  pivotRight: 5,
  nyCrtTimezone: "America/New_York",
  requirePointC: false,
  h42hRequireBodyBreak: true
};

// src/engine/analyzer.ts
var STATUS_RANK = {
  CONFIRMED: 0,
  AWAITING_CONFIRMATION: 1,
  FORMING: 2,
  UNCLEAR: 3,
  INVALIDATED: 4
};
function analyzeMultiFrame(input) {
  const settings = { ...DEFAULT_ENGINE_SETTINGS, ...input.settings };
  const mkt = market(input.symbol) ?? DEFAULT_CUSTOM_MARKET;
  const viewedTf = input.viewedTimeframe;
  const candles = input.frames[viewedTf] ?? [];
  const lastBar = candles[candles.length - 1];
  const formingBar = input.forming?.[viewedTf];
  const evalEpochSec = input.now !== null ? Math.floor(input.now.getTime() / 1e3) : lastBar?.t !== void 0 ? lastBar.t + 1 : Math.floor(Date.now() / 1e3);
  const dataIntegrity = validateCandles(
    candles,
    viewedTf,
    input.dataSource === "LIVE_FEED" ? evalEpochSec : void 0,
    mkt.weekendClosed
  );
  const dataFreshness = input.dataSource === "PHOTO_OCR" ? "STATIC_PHOTO" : input.dataSource === "HISTORICAL_UPLOAD" || input.dataSource === "TEST_FIXTURE" || input.dataSource === "DEMONSTRATION" ? "HISTORICAL" : dataIntegrity.stale ? "DELAYED_OR_CLOSED" : "LIVE";
  const price = formingBar?.c ?? lastBar?.c ?? 0;
  const atrArr = candles.length ? atrSeries(candles) : [0];
  const atr = atrArr[atrArr.length - 1] ?? 0;
  const viewSlice = candles.slice(-120);
  const rangeHigh = viewSlice.length ? Math.max(...viewSlice.map((k) => k.h)) : 0;
  const rangeLow = viewSlice.length ? Math.min(...viewSlice.map((k) => k.l)) : 0;
  const position = rangeHigh > rangeLow ? (rangeHigh - price) / (rangeHigh - rangeLow) : 0.5;
  const hasReliableTime = input.now !== null || lastBar?.t !== void 0 && input.dataSource !== "PHOTO_OCR";
  const sessionInfo = hasReliableTime ? {
    londonTime: getLocalParts(evalEpochSec, "Europe/London").isoFormatted,
    newYorkTime: getLocalParts(evalEpochSec, "America/New_York").isoFormatted,
    lagosTime: getLocalParts(evalEpochSec, "Africa/Lagos").isoFormatted,
    londonKillzoneOpen: isLondonKillzone(evalEpochSec),
    nyKillzone: nyKillzone(evalEpochSec),
    quarterlyWindow: quarterlyWindow(
      evalEpochSec,
      settings.nyCrtTimezone === "Africa/Lagos" ? "Africa/Lagos" : "America/New_York"
    ).bandLabel,
    timezoneNotice: "Europe/London & America/New_York handled via IANA DST database. Quarterly Theory & NY CRT Page 93 clock reference timezone remains unresolved (configurable)."
  } : {
    londonTime: "Unavailable (no timestamp)",
    newYorkTime: "Unavailable (no timestamp)",
    lagosTime: "Unavailable (no timestamp)",
    londonKillzoneOpen: false,
    nyKillzone: null,
    quarterlyWindow: null,
    timezoneNotice: "Static screenshot or untimed dataset: session timing cannot be computed."
  };
  let structureDrawings = [];
  let levelsSummary = [];
  const setups = [];
  if (!dataIntegrity.clean) {
    return {
      schemaVersion: "4.0.0",
      symbol: input.symbol,
      evaluationTimestamp: new Date(evalEpochSec * 1e3).toISOString(),
      evaluationEpochSec: evalEpochSec,
      dataSource: input.dataSource,
      dataFreshness,
      primaryTimeframe: viewedTf,
      executionTimeframe: input.executionTimeframe,
      price,
      atr,
      range: { high: rangeHigh, low: rangeLow, position, zone: position >= 0.5 ? "DISCOUNT" : "PREMIUM" },
      sessionInfo,
      dataIntegrity,
      setups: [],
      structureDrawings: [],
      levelsSummary: [],
      discretionaryNote: {
        label: "Fibo Circle & Ts 45\xB0 Tool",
        pages: [77, 140, 144, 147, 152],
        note: "Supplementary discretionary visual aids only; excluded from mechanical triggers."
      },
      unresolvedSummary: ["Fatal candle data integrity errors detected. Recognition withheld until data is clean."]
    };
  }
  if (candles.length >= 20) {
    const pivots2 = detectCausalPivots(candles, settings.pivotLeft, settings.pivotRight, "wick", candles.length - 1);
    const struct = analyzeMarketStructure(candles, viewedTf, pivots2, mkt.calibration.minMovePct);
    const levels = detectMsnrAndOclLevels(candles, atrArr, mkt);
    const { sweeps } = detectLiquiditySweeps(candles, pivots2, input.frames.D1, atrArr, 30);
    levelsSummary = levels.slice(-16).map((l) => l.history);
    const recentPts = struct.labeledPoints.slice(-8);
    for (const pt of recentPts) {
      structureDrawings.push({
        id: `core-pt-${pt.role}-${pt.index}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "STRUCTURAL_POINT",
        category: "structure",
        label: pt.role,
        purpose: `Causal structural ${pt.role} on ${viewedTf}`,
        timeframe: viewedTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: pt.index, time: pt.time, price: pt.price }],
        colorRole: pt.role === "HIGH" || pt.role === "HH" || pt.role === "LH" ? "sell" : "buy"
      });
    }
    for (const ev of struct.events.slice(-3)) {
      structureDrawings.push({
        id: `core-ev-${ev.kind}-${ev.index}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "HORIZONTAL_LINE",
        category: "structure",
        label: ev.kind,
        purpose: `${ev.kind} (${ev.direction}) at ${ev.brokenPrice.toFixed(mkt.decimals)}${ev.idmSwept ? " [IDM swept]" : " [Without IDM]"}`,
        timeframe: viewedTf,
        lifecycle: "ACTIVE",
        confirmed: true,
        anchors: [{ index: ev.brokenIndex, time: candles[ev.brokenIndex]?.t ?? null, price: ev.brokenPrice }],
        colorRole: ev.direction === "BUY" ? "buy" : "sell",
        style: "dashed"
      });
    }
    for (const sw of sweeps.slice(0, 2)) {
      structureDrawings.push({
        id: `core-sweep-${sw.sweepIndex}-${sw.label}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "STRUCTURAL_POINT",
        category: "levels",
        label: `${sw.label} SWEEP`,
        purpose: `Turtle soup sweep of ${sw.label}`,
        timeframe: viewedTf,
        lifecycle: "TESTED_UNFRESH",
        confirmed: true,
        anchors: [{ index: sw.sweepIndex, time: sw.sweepTime, price: sw.extreme }],
        colorRole: "gold"
      });
    }
    for (const lvl of levels.filter((l) => Math.abs(l.price - price) <= 6 * (atr || 1e-6)).slice(-4)) {
      structureDrawings.push({
        id: `core-lvl-${lvl.id}`,
        strategyId: "CORE_STRUCTURE",
        setupId: "CORE",
        type: "HORIZONTAL_LINE",
        category: "levels",
        label: lvl.kind === "OCL_RUN" ? "OCL" : lvl.kind,
        purpose: `${lvl.kind} (${lvl.history.lifecycle})`,
        timeframe: viewedTf,
        lifecycle: lvl.history.lifecycle,
        confirmed: true,
        anchors: [{ index: lvl.history.creationIndex, time: lvl.history.creationTime, price: lvl.price }],
        colorRole: lvl.direction === "BUY" ? "buy" : "sell",
        style: "dashed"
      });
    }
  }
  const h4Candles = input.frames.H4 ?? (viewedTf === "H4" ? candles : void 0);
  const h2Candles = input.frames.H2 ?? (viewedTf === "H2" ? candles : void 0);
  const h1Candles = input.frames.H1 ?? (viewedTf === "H1" ? candles : void 0);
  const m30Candles = input.frames.M30 ?? (viewedTf === "M30" ? candles : void 0);
  const m15Candles = input.frames.M15 ?? (viewedTf === "M15" ? candles : void 0);
  const m5Candles = input.frames.M5 ?? (viewedTf === "M5" ? candles : void 0);
  const m1Candles = input.frames.M1 ?? (viewedTf === "M1" ? candles : void 0);
  setups.push(...evaluateApaStrategy(input.symbol, mkt, h4Candles, viewedTf, settings));
  setups.push(...evaluateTrendline123Strategy(input.symbol, mkt, candles, viewedTf, input.executionTimeframe, settings));
  setups.push(...evaluateH42hStrategy(input.symbol, mkt, h4Candles, h2Candles, viewedTf, input.executionTimeframe, settings));
  if (hasReliableTime) {
    setups.push(...evaluateLondonKillzoneStrategy(input.symbol, mkt, h4Candles, m15Candles, viewedTf, evalEpochSec));
  }
  setups.push(
    ...evaluateCrtStrategy(
      input.symbol,
      mkt,
      { h4: h4Candles, m30: m30Candles, h1: h1Candles, m15: m15Candles },
      viewedTf,
      settings
    )
  );
  setups.push(
    ...evaluateFiboStorylineStrategy(
      input.symbol,
      mkt,
      candles,
      m15Candles ?? m5Candles,
      viewedTf,
      input.executionTimeframe,
      settings
    )
  );
  setups.push(
    ...evaluateMasterConfluence(
      input.symbol,
      mkt,
      { h1: h1Candles, m15: m15Candles, m5: m5Candles, m1: m1Candles, d1: input.frames.D1 },
      viewedTf,
      hasReliableTime ? evalEpochSec : null,
      settings
    )
  );
  setups.sort(
    (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.passedConditions.length - a.passedConditions.length || a.strategyId.localeCompare(b.strategyId)
  );
  const unresolvedSummary = [
    .../* @__PURE__ */ new Set([
      ...setups.flatMap((s) => s.unresolvedConditions),
      ...ALCHEMIST_GROUND_TRUTH_REGISTRY.source_conflicts.map((c) => `Pages ${c.pages.join(",")}: ${c.issue}`)
    ])
  ];
  return {
    schemaVersion: "4.0.0",
    symbol: input.symbol,
    evaluationTimestamp: new Date(evalEpochSec * 1e3).toISOString(),
    evaluationEpochSec: evalEpochSec,
    dataSource: input.dataSource,
    dataFreshness,
    primaryTimeframe: viewedTf,
    executionTimeframe: input.executionTimeframe,
    price,
    atr,
    range: { high: rangeHigh, low: rangeLow, position, zone: position >= 0.5 ? "DISCOUNT" : "PREMIUM" },
    sessionInfo,
    dataIntegrity,
    setups,
    structureDrawings,
    levelsSummary,
    discretionaryNote: {
      label: "Fibo Circle & Ts 45\xB0 Tool",
      pages: [77, 140, 144, 147, 152],
      note: "Explicitly marked as discretionary visual aids in the source PDF, excluded from mechanical triggers."
    },
    unresolvedSummary
  };
}

// src/engine/geometry.ts
var mirror = (c) => c.map((k) => ({ o: -k.o, h: -k.l, l: -k.h, c: -k.c, t: k.t, v: k.v }));
function atrSeries2(c, n = 14) {
  const out = [];
  let a = 0;
  for (let i = 0; i < c.length; i++) {
    const tr = i ? Math.max(c[i].h - c[i].l, Math.abs(c[i].h - c[i - 1].c), Math.abs(c[i].l - c[i - 1].c)) : c[i].h - c[i].l;
    a = i < n ? (a * i + tr) / (i + 1) : (a * (n - 1) + tr) / n;
    out.push(a);
  }
  return out;
}
function swings(c, L, R) {
  const out = [];
  for (let i = L; i + R < c.length; i++) {
    let hi = true;
    let lo = true;
    for (let k = i - L; k <= i + R; k++) {
      if (k === i) continue;
      if (k < i ? c[k].h > c[i].h : c[k].h >= c[i].h) hi = false;
      if (k < i ? c[k].l < c[i].l : c[k].l <= c[i].l) lo = false;
    }
    if (hi) out.push({ i, p: c[i].h, type: "H", confirmed: i + R });
    if (lo) out.push({ i, p: c[i].l, type: "L", confirmed: i + R });
  }
  return out;
}
function zigzag(s) {
  const out = [];
  for (const x of s) {
    const last = out[out.length - 1];
    if (last && last.type === x.type) {
      if (x.type === "H" ? x.p >= last.p : x.p <= last.p) out[out.length - 1] = x;
    } else out.push(x);
  }
  return out;
}
function trendlines(c, sw, atr) {
  const n = c.length;
  const now = n - 1;
  const out = [];
  for (const side of ["L", "H"]) {
    const pts = sw.filter((s) => s.type === side).slice(-22);
    const sgn = side === "L" ? 1 : -1;
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) {
        const A2 = pts[a];
        const B2 = pts[b];
        if (B2.i - A2.i < 5) continue;
        const slope = (B2.p - A2.p) / (B2.i - A2.i);
        if (Math.abs(B2.p - A2.p) < 0.5 * atr[now]) continue;
        const at = (i) => A2.p + slope * (i - A2.i);
        let pure = true;
        for (let k = A2.i + 1; k < B2.i && pure; k++) {
          const wick = side === "L" ? c[k].l : c[k].h;
          if (sgn * (wick - at(k)) < -0.05 * atr[k]) pure = false;
        }
        if (!pure) continue;
        let brokenAt = null;
        let dead = false;
        let touches = 2;
        let lastTouch = B2.i;
        for (let k = B2.i + 1; k < n && !dead; k++) {
          const d = sgn * (c[k].c - at(k));
          if (brokenAt === null) {
            if (d < -0.05 * atr[k]) brokenAt = k;
            else {
              const wick = side === "L" ? c[k].l : c[k].h;
              if (Math.abs(wick - at(k)) <= 0.15 * atr[k] && k - lastTouch >= 3) {
                touches++;
                lastTouch = k;
              }
            }
          } else if (d > 0.25 * atr[k]) dead = true;
        }
        if (dead || Math.abs(at(now) - c[now].c) > 12 * atr[now]) continue;
        const score = touches * 3 + Math.min(4, (B2.i - A2.i) / 12) - (now - B2.i) / 40 - (brokenAt === null ? 0 : (now - brokenAt) / 25);
        out.push({ i1: A2.i, p1: A2.p, i2: B2.i, p2: B2.p, slope, side, touches, brokenAt, at, score });
      }
    }
  }
  out.sort((a, b) => b.score - a.score);
  const kept = [];
  for (const l of out) {
    const dup = kept.some(
      (k) => Math.abs(k.at(now) - l.at(now)) < 0.3 * atr[now] && Math.abs(k.slope - l.slope) < 0.04 * atr[now]
    );
    if (!dup) kept.push(l);
    if (kept.length >= 10) break;
  }
  return kept;
}
function supportLevels(c, atr) {
  const n = c.length;
  const out = [];
  for (let i = 3; i < n - 2; i++) {
    const near = c.slice(Math.max(0, i - 3), Math.min(n, i + 4));
    if (c[i].c < c[i].o && c[i + 1].c > c[i + 1].o && near.every((k) => k.c >= c[i].c)) {
      const j = [i + 1, i + 2].find((k) => k < n && c[k].c > c[i].h);
      if (j !== void 0) {
        const price = c[i].c;
        let touchedAt = null;
        let alive = true;
        for (let k = j + 1; k < n && alive; k++) {
          if (c[k].c < price - 0.05 * atr[k]) alive = false;
          else if (touchedAt === null && c[k].l <= price + 0.1 * atr[k]) touchedAt = k;
        }
        if (alive) {
          const extreme = Math.min(
            ...c.slice(Math.max(0, i - 1), j + 1).map((k) => k.l),
            ...touchedAt !== null ? c.slice(touchedAt).map((k) => k.l) : []
          );
          out.push({ kind: "V", price, from: i, extreme, touchedAt });
        }
      }
    }
    if (c[i].c > c[i].o && c[i + 1].c < c[i + 1].o && near.every((k) => k.c <= c[i].c)) {
      const j = [i + 1, i + 2].find((k) => k < n && c[k].c < c[i].l);
      if (j === void 0) continue;
      const price = c[i].c;
      let breakAt = -1;
      for (let k = j + 1; k < n; k++)
        if (c[k].c > price + 0.05 * atr[k]) {
          breakAt = k;
          break;
        }
      if (breakAt < 0) continue;
      let touchedAt = null;
      let alive = true;
      for (let k = breakAt + 1; k < n && alive; k++) {
        if (c[k].c < price - 0.05 * atr[k]) alive = false;
        else if (touchedAt === null && c[k].l <= price + 0.1 * atr[k]) touchedAt = k;
      }
      if (!alive) continue;
      const lows = c.slice(Math.max(j, breakAt - 8), breakAt + 1).map((k) => k.l);
      const extreme = Math.min(...lows, ...touchedAt !== null ? c.slice(touchedAt).map((k) => k.l) : []);
      out.push({
        kind: "RBS",
        price,
        from: i,
        extreme,
        breakAt,
        breakBody: (c[breakAt].c - c[breakAt].o) / atr[breakAt],
        touchedAt
      });
    }
  }
  return out;
}
function bullishQMs(c, z, atr) {
  const out = [];
  const n = c.length;
  for (let k = 0; k + 2 < z.length; k++) {
    const [L1, H1, L2] = [z[k], z[k + 1], z[k + 2]];
    if (L1.type !== "L" || L2.p >= L1.p) continue;
    let bms = -1;
    for (let i = L2.i + 1; i < n; i++) {
      if (c[i].c < L2.p) break;
      if (c[i].c > H1.p) {
        bms = i;
        break;
      }
    }
    if (bms < 0) continue;
    let alive = true;
    let touchedAt = null;
    let H2 = { i: bms, p: c[bms].h };
    for (let i = bms + 1; i < n; i++) {
      if (c[i].c < L2.p) {
        alive = false;
        break;
      }
      if (touchedAt === null && c[i].h > H2.p) H2 = { i, p: c[i].h };
      if (touchedAt === null && c[i].l <= L1.p + 0.1 * atr[i]) touchedAt = i;
    }
    if (!alive) continue;
    const body = Math.max(...c.slice(L2.i, bms + 1).map((b, q) => (b.c - b.o) / atr[L2.i + q]));
    out.push({ L1, H1, L2, bms, H2, displacement: body, touchedAt });
  }
  return out;
}
function bullishShift(c, sw, from = 0) {
  for (let k = c.length - 1; k >= Math.max(from, 1); k--) {
    let ref = null;
    for (const s of sw) if (s.type === "H" && s.confirmed < k) ref = s;
    if (!ref || !(c[k].c > ref.p && c[k - 1].c <= ref.p)) continue;
    let origin = ref.i;
    for (let i = ref.i; i <= k; i++) if (c[i].l < c[origin].l) origin = i;
    const held = c.slice(k + 1).every((b) => b.c >= c[origin].l);
    if (held) return { i: k, level: ref.p, origin };
    return null;
  }
  return null;
}
function pinkZone(c, s) {
  for (let i = Math.min(c.length - 1, s.i + 1); i >= Math.max(2, s.origin + 1); i--) {
    const gapLow = c[i - 2].h;
    const gapHigh = c[i].l;
    if (gapHigh > gapLow && c.slice(i + 1).every((b) => b.c >= gapLow))
      return { price: (gapLow + gapHigh) / 2, top: gapHigh, bottom: gapLow, from: "CE_FVG", i: i - 1 };
  }
  const o = c[s.origin];
  const bodyLow = Math.min(o.o, o.c);
  if (bodyLow - o.l > 0.3 * (o.h - o.l))
    return { price: (bodyLow + o.l) / 2, top: bodyLow, bottom: o.l, from: "WICK_05", i: s.origin };
  for (let i = s.i; i >= Math.max(0, s.origin - 3); i--)
    if (c[i].c < c[i].o) return { price: (c[i].o + c[i].c) / 2, top: c[i].o, bottom: c[i].c, from: "ORDER_BLOCK", i };
  return null;
}
function engulfing(c, i, tol) {
  if (i < 1) return false;
  const p = c[i - 1];
  const k = c[i];
  return p.c < p.o && k.c > k.o && k.c >= p.h && k.o <= p.c + tol;
}
function sellsideSweep(c, pools, lookback) {
  const n = c.length;
  let best = null;
  let latestBreakAt = -1;
  for (const pool of pools) {
    let hit = -1;
    for (let k = Math.max(0, pool.from); k < n; k++) {
      if (c[k].l < pool.price) {
        hit = k;
        break;
      }
    }
    if (hit < 0 || hit < n - lookback) continue;
    let outside = 0;
    let back = -1;
    let extreme = c[hit].l;
    for (let k = hit; k < n; k++) {
      extreme = Math.min(extreme, c[k].l);
      if (c[k].c >= pool.price) {
        back = k;
        break;
      }
      if (++outside >= 2) break;
    }
    if (outside >= 2) {
      if (hit > latestBreakAt) latestBreakAt = hit;
      continue;
    }
    if (back < 0) continue;
    if (c.slice(back + 1).some((k) => k.c < extreme)) continue;
    if (!best || back > best.at) best = { pool, at: back, extreme, label: pool.label, runaway: false };
  }
  const recentUnrecoveredBreak = best === null && latestBreakAt >= Math.max(0, n - 6);
  return { sweep: best, runaway: recentUnrecoveredBreak };
}
function killZone(now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const v = (t) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const m = v("hour") * 60 + v("minute");
  if (m >= 120 && m < 300) return "LONDON_OPEN";
  if (m >= 420 && m < 600) return "NY_AM_KILLZONE";
  if (m >= 810 && m < 960) return "NY_PM_KILLZONE";
  return "OUT_OF_SESSION";
}

// src/engine/engines.ts
var ENGINE_NAMES = {
  ENGINE_1_CLASSIC_VA: "Classic V / Classic A",
  ENGINE_2_RBS_SBR: "RBS / SBR retest",
  ENGINE_3_CLASSIC_QM: "Quasimodo",
  ENGINE_4_QMX_CONFLUENCE: "QMX: Quasimodo at a trendline cross",
  ENGINE_5_TWO_TL_POI_CONFLUENCE: "Two trendlines at a level",
  MASTER_COMPOSITE_MODEL: "Master institutional model"
};
var X_TOLERANCE = 0.15;
var VERTEX_TOLERANCE = 0.2;
var RETEST_WINDOW = 40;
var MIN_TARGET_ATR = 1;
function buildCtx(input, isBuy) {
  const f = (k) => isBuy ? k : mirror(k);
  const c = f(input.setup);
  const atr = atrSeries2(c);
  const now = c.length - 1;
  const hasMacro = !!input.macro && input.macro.length >= 30;
  const macro = hasMacro ? f(input.macro) : c;
  const price = (isBuy ? 1 : -1) * (input.price ?? input.setup[now].c);
  const mA = atrSeries2(macro);
  const mSw = swings(macro, 5, 5);
  const sw = swings(c, 5, 5);
  const tag = (s, all, one, many, aVal) => all.filter((o) => Math.abs(o.p - s.p) <= 0.1 * aVal).length > 1 ? many : one;
  const lows = mSw.filter((s) => s.type === "L");
  const highs = mSw.filter((s) => s.type === "H");
  const poolsLow = lows.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, lows, isBuy ? "SSL" : "BSL", isBuy ? "EQL" : "EQH", mA[macro.length - 1])
  }));
  const poolsHigh = highs.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, highs, isBuy ? "BSL" : "SSL", isBuy ? "EQH" : "EQL", mA[macro.length - 1])
  }));
  const setupLows = sw.filter((s) => s.type === "L");
  const setupHighs = sw.filter((s) => s.type === "H");
  const setupPoolsLow = setupLows.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, setupLows, isBuy ? "SSL" : "BSL", isBuy ? "EQL" : "EQH", atr[now])
  }));
  const setupPoolsHigh = setupHighs.map((s) => ({
    price: s.p,
    from: s.confirmed + 1,
    label: tag(s, setupHighs, isBuy ? "BSL" : "SSL", isBuy ? "EQH" : "EQL", atr[now])
  }));
  const macroSweep = sellsideSweep(macro, poolsLow, hasMacro ? 12 : 30);
  const setupSweep = hasMacro ? sellsideSweep(c, setupPoolsLow, 24) : { sweep: null, runaway: false };
  let sweep = setupSweep.sweep ?? macroSweep.sweep;
  let runaway = setupSweep.sweep || macroSweep.sweep ? false : macroSweep.runaway || setupSweep.runaway;
  if (input.daily && input.daily.length > 8 && input.setup[0].t) {
    const d = f(input.daily);
    const t0 = input.daily[input.daily.length - 1].t + 86400;
    const start = input.setup.findIndex((k) => k.t >= t0);
    if (start >= 0) {
      const pd = d[d.length - 1];
      const week = (t) => Math.floor((t / 86400 + 4) / 7);
      const current = week(input.setup[input.setup.length - 1].t);
      const wk = d.filter((k) => week(k.t) === current - 1);
      const own = [{ price: pd.l, from: start, label: isBuy ? "PDL" : "PDH" }];
      if (wk.length) own.push({ price: Math.min(...wk.map((k) => k.l)), from: start, label: isBuy ? "PWL" : "PWH" });
      const r = sellsideSweep(c, own, c.length);
      if (r.sweep) {
        sweep = r.sweep;
        runaway = false;
      } else {
        runaway ||= r.runaway;
      }
    }
  }
  const view = macro.slice(-120);
  const rangeHigh = Math.max(...view.map((k) => k.h));
  const rangeLow = Math.min(...view.map((k) => k.l));
  const setupView = c.slice(-120);
  const setupRangeHigh = Math.max(...setupView.map((k) => k.h));
  const untouchedMacro = poolsHigh.filter((p) => macro.slice(p.from).every((k) => k.h <= p.price));
  const untouchedSetup = hasMacro ? setupPoolsHigh.filter((p) => c.slice(p.from).every((k) => k.h <= p.price)) : [];
  const targets = [...untouchedSetup, ...untouchedMacro];
  const recentFrom = Math.max(0, c.length - 5);
  let recentIdx = recentFrom;
  for (let k = recentFrom; k < c.length; k++) if (c[k].h > c[recentIdx].h) recentIdx = k;
  const legHigh = Math.max(...c.slice(Math.max(0, c.length - 12)).map((k) => k.h));
  const recent = { price: c[recentIdx].h, from: recentIdx, label: isBuy ? "recent high" : "recent low" };
  if (recent.price >= legHigh && !targets.some((p) => Math.abs(p.price - recent.price) <= 0.1 * atr[now])) targets.push(recent);
  targets.sort((a, b) => a.price - b.price);
  const forming = input.forming ? f([input.forming])[0] : null;
  const activeWick = !!forming && [...poolsLow, ...hasMacro ? setupPoolsLow : []].some(
    (p) => forming.l < p.price && c[now].l >= p.price && price < p.price
  );
  return {
    c,
    atr,
    now,
    A: atr[now],
    price,
    macro,
    isBuy,
    entry: input.entry && input.entry.length > 40 ? f(input.entry) : null,
    lines: trendlines(c, sw, atr),
    sweep,
    runaway,
    activeWick,
    rangeHigh,
    rangeLow,
    setupRangeHigh,
    targets,
    zone: input.zone ?? (input.now ? killZone(input.now) : null),
    friction: market(input.symbol)?.cost ?? 0
  };
}
var lineMark = (l, now) => ({
  i1: l.i1,
  p1: l.p1,
  i2: Math.max(now, l.i2),
  p2: l.at(Math.max(now, l.i2)),
  kind: "trendline"
});
var fmtAtr = (d) => `${d.toFixed(2)} ATR`;
function crossCheck(x, poi, lines) {
  let best = null;
  let gap = Infinity;
  for (const l of lines) {
    const d = Math.abs(l.at(x.now) - poi) / x.A;
    if (d < gap) {
      gap = d;
      best = l;
    }
  }
  const base = { id: "x", label: "Trendline crosses the level [X]", tag: "PDF" };
  if (!best) {
    return {
      line: null,
      check: { ...base, state: "wait", detail: `No valid ${x.isBuy ? "descending" : "ascending"} trendline near this level.` }
    };
  }
  if (gap <= X_TOLERANCE) {
    return {
      line: best,
      check: {
        ...base,
        state: "pass",
        detail: `Line is ${fmtAtr(gap)} from the level (limit ${X_TOLERANCE}), ${best.touches} touches.`
      }
    };
  }
  const bars = (poi - best.at(x.now)) / best.slope;
  const soon = bars > 0 && bars < 25;
  return {
    line: soon || gap < 1 ? best : null,
    check: {
      ...base,
      state: "wait",
      detail: soon ? `Line reaches the level in about ${Math.ceil(bars)} candles.` : `Nearest line is ${fmtAtr(gap)} away; it must be within ${X_TOLERANCE}.`
    }
  };
}
function shiftAfterTouch(x, poi, touchedAt) {
  if (!x.entry) return { zone: null, found: false, originLow: null };
  const e = x.entry;
  const eA = atrSeries2(e);
  let from = Math.max(0, e.length - 180);
  if (touchedAt !== null && x.c[touchedAt]?.t !== void 0 && e[0]?.t !== void 0) {
    const tTouch = x.c[touchedAt].t;
    const aligned = e.findIndex((b) => b.t >= tTouch);
    if (aligned >= 0) from = Math.max(0, aligned - 2);
  }
  let touch = -1;
  for (let i = from; i < e.length; i++) {
    if (e[i].l <= poi + 0.15 * x.A) {
      touch = i;
      break;
    }
  }
  if (touch < 0) return { zone: null, found: false, originLow: null };
  const s = bullishShift(e, swings(e, 3, 3), touch + 1);
  if (!s || e[s.origin].l > poi + 0.5 * x.A || e[s.origin].l < poi - 1.5 * x.A) {
    return { zone: null, found: false, originLow: null };
  }
  const z = pinkZone(e, s);
  const lastE = eA[e.length - 1] || x.A * 0.2;
  const originLow = e[s.origin].l - 0.5 * lastE;
  return {
    zone: z && z.price <= x.price + 0.25 * lastE ? z : null,
    found: true,
    originLow
  };
}
function finish(x, d) {
  const shift = d.needShift || d.engine === "ENGINE_1_CLASSIC_VA" ? shiftAfterTouch(x, d.poi, d.touchedAt) : { zone: null, found: false, originLow: null };
  const checks = [...d.checks];
  const pz = shift.zone;
  const crossed = d.checks.some((k) => k.id === "x" && k.state === "pass");
  const refined = !!pz && (d.needShift || !crossed);
  const entry = refined ? pz.price : d.poi;
  let stop = d.stop;
  if (refined && shift.originLow !== null) stop = Math.min(stop, shift.originLow);
  const stopBroken = stop >= entry - 0.1 * x.A;
  if (stopBroken) stop = entry - Math.max(0.5 * x.A, Math.abs(entry - d.poi) + 0.5 * x.A);
  if (d.needShift || d.engine === "ENGINE_1_CLASSIC_VA" && !crossed) {
    checks.push({
      id: "shift",
      label: "Lower-timeframe shift (SHIF) after the touch",
      tag: "PDF",
      state: pz ? "pass" : x.entry ? "wait" : "unknown",
      detail: pz ? `Body close through structure; entry refined to ${{ CE_FVG: "the middle of the fair value gap", WICK_05: "half of the rejection wick", ORDER_BLOCK: "the middle of the order block" }[pz.from]}.` : !x.entry ? "Needs a lower-timeframe chart." : shift.found ? "Shift printed, but price has already left the refined entry. No chasing." : "No body close through structure since price touched the level."
    });
  }
  if (d.engine === "ENGINE_1_CLASSIC_VA") {
    const cx = checks.find((k) => k.id === "x");
    const sh = checks.find((k) => k.id === "shift");
    if (cx && sh?.state === "pass" && cx.state !== "pass") {
      cx.state = "pass";
      cx.detail = "Not needed: the refined-retest route is confirmed instead.";
    }
    if (cx && sh && sh.state !== "pass") {
      cx.label += " or the shift below";
    }
  }
  checks.push(
    x.sweep ? {
      id: "sweep",
      label: `${x.isBuy ? "Sell-side" : "Buy-side"} liquidity swept`,
      state: "pass",
      tag: "PDF",
      detail: `${x.sweep.label} was taken by a wick and price closed back inside.`
    } : x.runaway ? {
      id: "sweep",
      label: `${x.isBuy ? "Sell-side" : "Buy-side"} liquidity swept`,
      state: "fail",
      tag: "PDF",
      detail: "Two closes beyond the pool. That is momentum, not a sweep."
    } : {
      id: "sweep",
      label: `${x.isBuy ? "Sell-side" : "Buy-side"} liquidity swept`,
      state: "wait",
      tag: "PDF",
      detail: "No recent sweep. Without one a break counts as an inducement trap."
    }
  );
  const pos = (x.rangeHigh - entry) / Math.max(1e-9, x.rangeHigh - x.rangeLow);
  checks.push({
    id: "zone",
    label: x.isBuy ? "Entry in the discount half" : "Entry in the premium half",
    tag: "PDF",
    state: pos >= 0.5 ? "pass" : "fail",
    detail: x.isBuy ? `Entry sits at ${pos.toFixed(2)} of the range (0 = high, 1 = low). Buys need 0.50 or more.` : `Entry sits at ${(1 - pos).toFixed(2)} of the range (0 = high, 1 = low). Sells need 0.50 or less.`
  });
  checks.push({
    id: "session",
    label: "Inside a kill zone",
    tag: "PDF",
    state: x.zone === null ? "unknown" : x.zone === "OUT_OF_SESSION" ? "wait" : "pass",
    detail: x.zone === null ? "A photo does not carry a reliable time. Confirm it yourself." : x.zone === "OUT_OF_SESSION" ? "New York time is outside London 2\u20135, AM 7\u201310 and PM 13:30\u201316." : `${{ LONDON_OPEN: "London open", NY_AM_KILLZONE: "New York AM", NY_PM_KILLZONE: "New York PM" }[x.zone]} session is open.`
  });
  if (x.activeWick && !refined) {
    checks.push({
      id: "wick",
      label: "Not inside a live sweep wick",
      state: "wait",
      tag: "PDF",
      detail: "Price is under the pool right now. The source marks this SL IN SWPT / HIGH RISK."
    });
  }
  if (stopBroken) {
    checks.push({
      id: "stopside",
      label: "Stop is protected by structure",
      state: "fail",
      tag: "Correction",
      detail: "The swing that should protect this entry sits on the profit side of it, so there is no structural stop. The stop shown is only a placeholder half an ATR away. Do not trade it."
    });
  }
  const pool = x.targets.find((p) => p.price > entry + MIN_TARGET_ATR * x.A);
  const fallbackTarget = x.setupRangeHigh > entry + 0.5 * x.A ? { price: x.setupRangeHigh, label: x.isBuy ? "setup range high" : "setup range low" } : { price: x.rangeHigh, label: x.isBuy ? "range high (DRH)" : "range low (DRL)" };
  const override = d.targetOverride && d.targetOverride.price > entry + 0.5 * x.A ? d.targetOverride : null;
  const candidate = override && pool && pool.price < override.price - 0.25 * x.A ? { price: pool.price, label: pool.label } : override;
  const raw = candidate ?? (pool ? { price: pool.price, label: pool.label } : fallbackTarget);
  const risk = entry - stop;
  const reward = raw.price - entry;
  const rr = risk > 0 ? reward / risk : 0;
  const netRr = risk > 0 ? (reward - x.friction) / (risk + x.friction) : 0;
  checks.push({
    id: "rr",
    label: "Reward outweighs risk after costs",
    tag: "Assumption",
    state: netRr >= 1 ? "pass" : "fail",
    detail: `${Math.max(0, netRr).toFixed(2)} to 1 after spread and slippage to the ${raw.label} (${fmtAtr(reward / x.A)} away, risk ${fmtAtr(risk / x.A)}). Minimum is 1. The blueprint sets no minimum, so this one is added.`
  });
  const distanceAtr = (x.price - entry) / x.A;
  const atPoi = d.touchedAt !== null && x.now - d.touchedAt <= 3;
  const arrived = atPoi || Math.abs(distanceAtr) <= 0.15 || refined;
  checks.push({
    id: "retest",
    label: "Price is at the entry",
    tag: "PDF",
    state: arrived ? "pass" : "wait",
    detail: arrived ? "The level is being retested now." : `${fmtAtr(Math.abs(distanceAtr))} away. Wait for the retest, do not chase.`
  });
  let status;
  if (x.price < stop || checks.some((k) => k.state === "fail")) status = "INVALIDATED";
  else if (checks.every((k) => k.state === "pass")) status = "QUALIFIED";
  else if (Math.abs(distanceAtr) <= 1.5 || atPoi) status = "WAITING";
  else status = "FORMING";
  return {
    engine: d.engine,
    direction: x.isBuy ? "BUY" : "SELL",
    status,
    modality: refined ? "LTF_REFINED_RETEST" : "DIRECT_CONFLUENCE_LIMIT",
    poiType: d.poiType,
    refinedFrom: refined ? pz.from : void 0,
    poi: d.poi,
    entry,
    stop,
    target: raw.price,
    targetLabel: raw.label,
    rr,
    netRr,
    distanceAtr,
    confirmation: d.confirmation,
    checks,
    marks: d.marks,
    dots: d.dots
  };
}
function buySide(x) {
  const drafts = [];
  const V = x.isBuy ? "CLASSIC_V" : "CLASSIC_A";
  const R = x.isBuy ? "RBS_LEVEL" : "SBR_LEVEL";
  const vName = x.isBuy ? "Classic V" : "Classic A";
  const rName = x.isBuy ? "RBS" : "SBR";
  const usable = (touchedAt) => touchedAt === null || x.now - touchedAt <= 3;
  const reach = (p) => p <= x.price + 0.6 * x.A && p >= x.price - 8 * x.A;
  const levels = supportLevels(x.c, x.atr).filter((l) => reach(l.price));
  const live = levels.filter((l) => usable(l.touchedAt));
  const descending = x.lines.filter((l) => l.slope < 0);
  const fresh = (l) => ({
    id: "fresh",
    label: "Level is fresh",
    state: "pass",
    tag: "Research",
    detail: l.touchedAt === null ? "No wick has touched it since it formed." : "This is its first touch."
  });
  for (const l of live.filter((k) => k.kind === "V")) {
    const cross = crossCheck(x, l.price, descending);
    drafts.push({
      engine: "ENGINE_1_CLASSIC_VA",
      poiType: V,
      poi: l.price,
      stop: l.extreme - 0.5 * x.A,
      touchedAt: l.touchedAt,
      confirmation: x.isBuy ? "CLASSIC_V_REJECTION" : "CLASSIC_A_REJECTION",
      checks: [
        {
          id: "poi",
          label: `${vName} with a fast rejection`,
          state: "pass",
          tag: "PDF",
          detail: "Next candles closed beyond the rejecting candle within two bars."
        },
        fresh(l),
        cross.check
      ],
      marks: cross.line ? [lineMark(cross.line, x.now)] : [],
      dots: [{ i: l.from, p: l.price, label: vName }]
    });
    drafts.push({
      engine: "MASTER_COMPOSITE_MODEL",
      poiType: V,
      poi: l.price,
      stop: l.extreme - 0.5 * x.A,
      touchedAt: l.touchedAt,
      needShift: true,
      confirmation: x.isBuy ? "CLASSIC_V_REJECTION" : "CLASSIC_A_REJECTION",
      targetOverride: { price: x.rangeHigh, label: x.isBuy ? "range high (DRH)" : "range low (DRL)" },
      checks: [
        {
          id: "poi",
          label: `Unmitigated ${vName}`,
          state: "pass",
          tag: "PDF",
          detail: x.isBuy ? "Macro support for the full buy lifecycle." : "Mirror of the buy lifecycle; the blueprint only coded the buy side."
        }
      ],
      marks: [],
      dots: [{ i: l.from, p: l.price, label: vName }]
    });
  }
  for (const l of live.filter((k) => k.kind === "RBS")) {
    drafts.push({
      engine: "ENGINE_2_RBS_SBR",
      poiType: R,
      poi: l.price,
      stop: l.extreme - 0.5 * x.A,
      touchedAt: l.touchedAt,
      confirmation: "NONE",
      checks: [
        {
          id: "break",
          label: "Broken by a strong candle body",
          state: (l.breakBody ?? 0) >= 0.6 ? "pass" : "fail",
          tag: "PDF",
          detail: `Breakout body was ${fmtAtr(l.breakBody ?? 0)}; at least 0.60 counts as displacement (assumed value).`
        },
        fresh(l)
      ],
      marks: [],
      dots: [
        { i: l.from, p: l.price, label: x.isBuy ? "Old resistance" : "Old support" },
        { i: l.breakAt, p: x.c[l.breakAt].c, label: "Break" }
      ]
    });
  }
  for (const l of x.lines.filter((k) => k.side === "H" && k.slope < 0 && k.brokenAt !== null)) {
    const b = l.brokenAt;
    const age = x.now - b;
    if (age > RETEST_WINDOW) continue;
    const legStart = Math.max(0, b - 8);
    let legLowIdx = legStart;
    for (let k = legStart; k <= b; k++) if (x.c[k].l < x.c[legLowIdx].l) legLowIdx = k;
    const legLow = x.c[legLowIdx].l;
    const p = l.at(x.now);
    if (p <= legLow + 0.1 * x.A) continue;
    if (!reach(p)) continue;
    if (x.price < p - 0.35 * x.A) continue;
    let touched = null;
    let postLow = Infinity;
    for (let k = b + 1; k <= x.now; k++) {
      postLow = Math.min(postLow, x.c[k].l);
      if (touched === null && x.c[k].l <= l.at(k) + 0.1 * x.atr[k]) touched = k;
    }
    if (postLow < legLow - 0.05 * x.A) continue;
    if (!usable(touched)) continue;
    const body = (x.c[b].c - x.c[b].o) / x.atr[b];
    const protect = Math.min(legLow, postLow);
    drafts.push({
      engine: "ENGINE_2_RBS_SBR",
      poiType: R,
      poi: p,
      stop: protect - 0.5 * x.A,
      touchedAt: touched,
      confirmation: "NONE",
      checks: [
        {
          id: "break",
          label: "Trendline broken by a strong candle body",
          state: body >= 0.6 ? "pass" : "fail",
          tag: "PDF",
          detail: `Breakout body was ${fmtAtr(body)}; at least 0.60 counts as displacement (assumed value). Break was ${age} candle${age === 1 ? "" : "s"} ago (retest window ${RETEST_WINDOW}).`
        },
        {
          id: "structure",
          label: "Retest level still inside the breakout leg",
          state: "pass",
          tag: "Correction",
          detail: `Line sits ${fmtAtr((p - legLow) / x.A)} beyond the breakout swing; stop is half an ATR past that swing, not a fixed distance from the entry.`
        }
      ],
      marks: [lineMark(l, x.now)],
      dots: [
        { i: b, p: x.c[b].c, label: "Break" },
        { i: legLowIdx, p: legLow, label: "Breakout swing" }
      ]
    });
  }
  const z = zigzag(swings(x.c, 3, 3));
  for (const q of bullishQMs(x.c, z, x.atr)) {
    if (!usable(q.touchedAt) || !reach(q.L1.p)) continue;
    const marks = [
      [q.L1.i, q.L1.p, q.H1.i, q.H1.p],
      [q.H1.i, q.H1.p, q.L2.i, q.L2.p],
      [q.L2.i, q.L2.p, q.H2.i, q.H2.p]
    ].map(([i1, p1, i2, p2]) => ({ i1, p1, i2, p2, kind: "leg" }));
    const dots = [
      { i: q.L1.i, p: q.L1.p, label: "Shoulder" },
      { i: q.L2.i, p: q.L2.p, label: "Head" },
      { i: q.bms, p: x.c[q.bms].c, label: "BMS" }
    ];
    const shape = [
      {
        id: "qm",
        label: "Shoulder, head and structure break",
        state: "pass",
        tag: "PDF",
        detail: "The head took the shoulder's liquidity, then a body closed through the swing between them."
      },
      {
        id: "disp",
        label: "Break shows displacement",
        state: q.displacement >= 0.8 ? "pass" : "fail",
        tag: "PDF",
        detail: `Largest body in the break leg was ${fmtAtr(q.displacement)}; at least 0.80 is needed (assumed value).`
      }
    ];
    const base = {
      poiType: "QM_LEVEL",
      poi: q.L1.p,
      stop: q.L2.p - 0.5 * x.A,
      touchedAt: q.touchedAt,
      dots,
      targetOverride: { price: q.H2.p, label: x.isBuy ? "high of the QM" : "low of the QM" }
    };
    drafts.push({ ...base, engine: "ENGINE_3_CLASSIC_QM", confirmation: "NONE", checks: shape, marks });
    const cross = crossCheck(x, q.L1.p, descending);
    let eng = false;
    for (let k = Math.max(1, x.now - 2); k <= x.now; k++) {
      if (engulfing(x.c, k, 0.05 * x.A) && Math.min(x.c[k].l, x.c[k - 1].l) <= q.L1.p + 0.15 * x.A) eng = true;
    }
    if (cross.line) {
      drafts.push({
        ...base,
        engine: "ENGINE_4_QMX_CONFLUENCE",
        confirmation: eng ? x.isBuy ? "BULLISH_ENGULFING" : "BEARISH_ENGULFING" : "NONE",
        checks: [
          ...shape,
          cross.check,
          {
            id: "engulf",
            label: "Engulfing candle at the cross",
            state: eng ? "pass" : "wait",
            tag: "PDF",
            detail: eng ? "Body closed beyond the whole previous candle at the level." : "No engulfing candle at the level yet."
          }
        ],
        marks: [...marks, lineMark(cross.line, x.now)]
      });
    }
  }
  for (const l of live) {
    const close = x.lines.map((t) => ({ t, d: Math.abs(t.at(x.now) - l.price) / x.A })).sort((a, b) => a.d - b.d).slice(0, 5);
    let pick = null;
    for (let i = 0; i < close.length; i++) {
      for (let j = i + 1; j < close.length; j++) {
        const [a, b] = [close[i].t, close[j].t];
        const d = Math.max(close[i].d, close[j].d);
        if (a.slope * b.slope > 0 && Math.abs(a.slope - b.slope) < 0.05 * x.A) continue;
        if (d <= 1 && (!pick || d < pick.d)) pick = { a, b, d };
      }
    }
    if (!pick) continue;
    const ok = pick.d <= VERTEX_TOLERANCE;
    const recentLow = Math.min(...x.c.slice(-3).map((k) => k.l));
    drafts.push({
      engine: "ENGINE_5_TWO_TL_POI_CONFLUENCE",
      poiType: l.kind === "V" ? V : R,
      poi: l.price,
      stop: Math.min(recentLow, l.price) - x.A,
      touchedAt: l.touchedAt,
      confirmation: "NONE",
      checks: [
        {
          id: "poi",
          label: `Fresh ${l.kind === "V" ? vName : rName} level`,
          state: "pass",
          tag: "PDF",
          detail: "Horizontal leg of the three-way cross."
        },
        {
          id: "vertex",
          label: "Both trendlines meet the level",
          state: ok ? "pass" : "wait",
          tag: "Diagram",
          detail: `Farther line is ${fmtAtr(pick.d)} from the level (limit ${VERTEX_TOLERANCE}).`
        }
      ],
      marks: [lineMark(pick.a, x.now), lineMark(pick.b, x.now)],
      dots: [{ i: l.from, p: l.price, label: l.kind === "V" ? vName : rName }]
    });
  }
  return {
    setups: drafts.map((d) => finish(x, d)),
    levels: levels.map((l) => ({ kind: l.kind === "V" ? V : R, price: l.price, from: l.from, fresh: l.touchedAt === null }))
  };
}
var RANK = { QUALIFIED: 0, WAITING: 1, FORMING: 2, UNCERTAIN: 3, INVALIDATED: 4, NO_SETUP: 5 };
var passed = (s) => s.checks.filter((k) => k.state === "pass").length / s.checks.length;
function negate(s) {
  return {
    ...s,
    poi: -s.poi,
    entry: -s.entry,
    stop: -s.stop,
    target: -s.target,
    distanceAtr: -s.distanceAtr,
    marks: s.marks.map((m) => ({ ...m, p1: -m.p1, p2: -m.p2 })),
    dots: s.dots.map((d) => ({ ...d, p: -d.p }))
  };
}
function analyse(input) {
  const b = buildCtx(input, true);
  const s = buildCtx(input, false);
  const buys = buySide(b);
  const sells = buySide(s);
  const all = [...buys.setups, ...sells.setups.map(negate)];
  all.sort((p, q) => RANK[p.status] - RANK[q.status] || passed(q) - passed(p) || Math.abs(p.distanceAtr) - Math.abs(q.distanceAtr));
  const seen = /* @__PURE__ */ new Set();
  const setups = [];
  for (const k of all) {
    const key = k.engine + k.direction;
    if (seen.has(key)) continue;
    seen.add(key);
    setups.push(k);
  }
  const position = (b.rangeHigh - b.price) / Math.max(1e-9, b.rangeHigh - b.rangeLow);
  const line = (l, sg) => ({
    i1: l.i1,
    p1: sg * l.p1,
    i2: b.now,
    p2: sg * l.at(b.now),
    touches: l.touches,
    broken: l.brokenAt !== null
  });
  const sw = swings(b.c, 5, 5);
  const swS = swings(s.c, 5, 5);
  const up = bullishShift(b.c, sw);
  const dn = bullishShift(s.c, swS);
  const lastShift = up && (!dn || up.i > dn.i) ? { direction: "BUY", i: up.i, price: up.level } : dn ? { direction: "SELL", i: dn.i, price: -dn.level } : null;
  return {
    setups,
    range: { high: b.rangeHigh, low: b.rangeLow, position, zone: position >= 0.5 ? "DISCOUNT" : "PREMIUM" },
    sweeps: { buy: b.sweep?.label ?? null, sell: s.sweep?.label ?? null },
    killZone: b.zone,
    atr: b.A,
    price: b.price,
    levels: [...buys.levels, ...sells.levels.map((l) => ({ ...l, price: -l.price }))],
    lines: b.lines.slice(0, 6).map((l) => line(l, 1)),
    lastShift
  };
}

// src/engine/pdf/patterns-a.json
var patterns_a_default = {
  schema: "alchemist-pdf-patterns/1",
  source: "Alchemist_MSNR_Guide_reconstructed.pdf \xB7 JSON extract v0.2 (parts 1-16; part 7 = pages 47-54 and pages 9, 16 not received) + pages 10-15 extract v0.1",
  format: {
    points: "[id, sketch level estimate 0-100 or null, role?] \u2014 estimates are ORDER hints only; for traced records the heights were read off the trace sheets and are sketch hints only (types are explicit)",
    rel: "[id, left, op, right, source, required]",
    fields: "candles binder: point id \u2192 [candle offset, field]",
    types: "pivots binder: explicit high/low where the sketch order alone is ambiguous",
    place: "original drawing label placed on a point"
  },
  evaluation_rules: {
    required_false: "observed in this one drawing; report it but do not require it",
    missing_tolerance: "result is UNKNOWN until a tolerance is set; never CONFIRMED",
    price_field: "line drawings use close",
    estimated_levels: "ordering hints only; never use as price values or ratios"
  },
  patterns: [
    { id: "ALC-P08-D2", name: "Bearish engulfing at resistance", variant: "candle", page: 8, dir: "bearish", binder: "candles", points: [["C1o", 55], ["C1c", 80], ["C2o", 82], ["C2c", 30]], fields: { C1o: [0, "o"], C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"] }, rel: [["C1", "C2o", "gt", "C1c", "drawn", true], ["C2", "C2c", "lt", "C1o", "drawn", true], ["C3", "C1c", "gt", "C1o", "observed_swing_order", false], ["C4", "C2o", "gt", "C1c", "observed_swing_order", false], ["C5", "C2c", "lt", "C2o", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "BEARISH ENGULFING" }], labels: ["BEARISH ENGULFING"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given", "'At resistance' context is not among the drawn conditions"] },
    { id: "ALC-P08-D4", name: "Bullish engulfing at support", variant: "candle", page: 8, dir: "bullish", binder: "candles", points: [["C1o", 45], ["C1c", 20], ["C2o", 18], ["C2c", 70]], fields: { C1o: [0, "o"], C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"] }, rel: [["C1", "C2o", "lt", "C1c", "drawn", true], ["C2", "C2c", "gt", "C1o", "drawn", true], ["C3", "C1c", "lt", "C1o", "observed_swing_order", false], ["C4", "C2o", "lt", "C1c", "observed_swing_order", false], ["C5", "C2c", "gt", "C2o", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "BULLISH ENGULFING" }], labels: ["BULLISH ENGULFING"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given", "'At support' context is not among the drawn conditions"] },
    { id: "ALC-P10-D1", name: "SNR (RESISTANCE) / A formation", variant: "candlestick_schematic", page: 10, dir: "bearish", binder: "candles", verification: "traced_and_plotted", points: [["C1", 40, "bullish candle"], ["C2", 60, "bullish candle, level anchor"], ["C3", 55, "bearish candle"]], fields: { C1: [0, "*"], C2: [1, "*"], C3: [2, "*"] }, rel: [["C1", "C2", "candle_direction", "bullish", "stated p10", true], ["C2", "C3", "candle_direction", "bearish", "stated p10", true], ["C3", "C2.close", "equal_within_tolerance", "C3.open", "stated p10", true], ["C4", "C2.close", "gt", "C1.close", "drawn", false], ["C5", "C3.high", "gt", "C2.close", "drawn", false], ["C6", "C3.close", "lt", "C2.open", "drawn", false]], lines: [{ type: "horizontal", anchors: ["C2.close"], label: "SNR (RESISTANCE)" }], labels: ["SNR (RESISTANCE)", "CANDLESTICK CHART", "THE FOCUS IS ON BULLISH CANDLE'S CLOSE", "red dot above C2"], place: { C2: "SNR" }, detect: ["C1", "C2", "C3"], unresolved: ["Tolerance for equal prices is not given", "Timeframe is not given by this drawing", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P10-D2", name: "SNR (RESISTANCE) / A formation", variant: "line_schematic", page: 10, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["S", 10, "start"], ["A", 90, "apex"], ["E", 10, "end"]], types: { S: "L", A: "H", E: "L" }, rel: [["C1", "A", "gt", "S", "drawn", true], ["C2", "A", "gt", "E", "drawn", true]], lines: [{ type: "horizontal", anchors: ["A"], label: "SNR (RESISTANCE)" }], labels: ["LINE CHART"], detect: ["C1", "C2"], unresolved: ["Timeframe is not given by this drawing", "Minimum leg size is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P10-D3", name: "Resistance", variant: "real_line_chart_example", page: 10, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["S", 5, "start of rally"], ["A", 60, "resistance apex"], ["L", 45, "pullback low"], ["B", 75, "later close above the level"], ["E", 95, "last high"]], types: { S: "L", A: "H", L: "L", B: "H", E: "H" }, rel: [["C1", "A", "gt", "S", "drawn", true], ["C2", "L", "lt", "A", "drawn", true], ["C3", "B", "gt", "A", "drawn", false], ["C4", "E", "gt", "A", "drawn", false]], lines: [{ type: "horizontal", anchors: ["A"], label: "Resistance" }], labels: ["Resistance", "Bam FX", "red dot at A"], detect: ["C1", "C2"], unresolved: ["Timeframe is not given by this drawing", "The level is later broken upward; the drawing marks no entry and no flip", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P11-D1", name: "SNR (SUPPORT) / V formation", variant: "candlestick_schematic", page: 11, dir: "bullish", binder: "candles", verification: "traced_and_plotted", cm: true, points: [["C1", 60, "bearish candle"], ["C2", 40, "bearish candle, level anchor"], ["C3", 45, "bullish candle"]], fields: { C1: [0, "*"], C2: [1, "*"], C3: [2, "*"] }, rel: [["C1", "C2", "candle_direction", "bearish", "stated p11", true], ["C2", "C3", "candle_direction", "bullish", "stated p11", true], ["C3", "C2.close", "equal_within_tolerance", "C3.open", "stated p11", true], ["C4", "C2.low", "lt", "C2.close", "drawn", false], ["C5", "C3.close", "gt", "C2.open", "drawn", false]], lines: [{ type: "horizontal", anchors: ["C2.close"], label: "SNR (SUPPORT)" }], labels: ["SNR (SUPPORT)", "DRAW LINE ACROSS THE BEARISH CANDLE'S CLOSE", "blue dot below C2 wick"], place: { C2: "SNR" }, detect: ["C1", "C2", "C3"], unresolved: ["Tolerance for equal prices is not given", "Timeframe is not given by this drawing", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P11-D2", name: "SNR (SUPPORT) / V formation", variant: "line_schematic", page: 11, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", cm: true, points: [["S", 60, "start"], ["V", 5, "trough"], ["E", 90, "end"]], types: { S: "H", V: "L", E: "H" }, rel: [["C1", "V", "lt", "S", "drawn", true], ["C2", "V", "lt", "E", "drawn", true], ["C3", "E", "gt", "S", "drawn", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "SNR (SUPPORT)" }], labels: [], detect: ["C1", "C2"], unresolved: ["Timeframe is not given by this drawing", "Minimum leg size is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P11-D3", name: "Support", variant: "real_line_chart_example", page: 11, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", cm: true, points: [["H", 90, "prior swing high"], ["V", 5, "support trough"], ["R", 60, "first rally high"], ["E", 95, "last high"]], types: { H: "H", V: "L", R: "H", E: "H" }, rel: [["C1", "V", "lt", "H", "drawn", true], ["C2", "R", "gt", "V", "drawn", true], ["C3", "E", "gt", "H", "drawn", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "Support" }], labels: ["Bam FX", "red dot just above and left of V"], detect: ["C1", "C2"], unresolved: ["Timeframe is not given by this drawing", "Meaning of red dot is not stated", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P12-D1", name: "Resistance becoming support (RBS)", variant: "real_candle_chart", page: 12, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", points: [["R", 50, "resistance swing high"], ["L", 10, "low after rejection"], ["B", 50, "break above"], ["H", 95, "high after break"], ["T", 50, "retest"]], types: { R: "H", L: "L", B: "H", H: "H", T: "L" }, rel: [["C1", "L", "lt", "R", "drawn", true], ["C2", "B", "gt", "R", "stated p12", true], ["C3", "H", "gt", "R", "drawn", true], ["C4", "T", "equal_within_tolerance", "R", "stated p12", true]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS" }], zones: [{ type: "zone", anchors: ["R"], label: "level band" }], labels: ["RBS", "Bam FX", "two red dots: R and T"], place: { T: "RBS" }, detect: ["C1", "C2", "C3", "C4"], entry: ["Retest of the flipped level (stated in page 23 box, not labelled on this drawing)"], unresolved: ["Tolerance for equal prices is not given", "Timeframe is not given by this drawing", "Whether a break needs a candle close or only a wick is not given", "B (break) and H (high after break) are bound as two separate swing highs; a single-leg break with no pullback between them will not bind this drawing (ALC-P12-D2 covers that shape)", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P12-D2", name: "Resistance becoming support (RBS)", variant: "inset_schematic", page: 12, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", points: [["S", 10, "start below level"], ["R", 45, "first touch from below"], ["L", 5, "low"], ["H", 80, "high above level"], ["T", 45, "retest from above"], ["E", 95, "continuation"]], types: { S: "L", R: "H", L: "L", H: "H", T: "L", E: "H" }, rel: [["C1", "S", "lt", "R", "drawn", true], ["C2", "L", "lt", "R", "drawn", true], ["C3", "H", "gt", "R", "drawn", true], ["C4", "T", "equal_within_tolerance", "R", "stated p12", true], ["C5", "E", "gt", "H", "drawn", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS" }], labels: ["small label, unreadable"], place: { T: "RBS" }, detect: ["C1", "C2", "C3", "C4"], entry: ["Retest of the flipped level (stated in page 23 box, not labelled on this drawing)"], unresolved: ["Tolerance for equal prices is not given", "Timeframe is not given by this drawing", "Small label under the schematic cannot be read", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P12-D3", name: "Support becoming resistance (SBR)", variant: "real_candle_chart", page: 12, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["S", 70, "support swing low"], ["L", 5, "low after break"], ["T", 70, "retest from below"], ["X", 25, "rejection"]], types: { S: "L", L: "L", T: "H", X: "L" }, rel: [["C1", "L", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "stated p12", true], ["C3", "X", "lt", "T", "drawn", true]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], zones: [{ type: "zone", anchors: ["S"], label: "level band" }], labels: ["Bam FX", "two red dots: S and T"], place: { T: "SBR" }, detect: ["C1", "C2", "C3"], entry: ["Retest of the flipped level (stated in page 23 box, not labelled on this drawing)"], unresolved: ["Tolerance for equal prices is not given", "Timeframe is not given by this drawing", "SOURCE CONFLICT: page 12 text says price breaks support to the upside; the drawing breaks downward", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P12-D4", name: "Support becoming resistance (SBR)", variant: "inset_schematic", page: 12, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["S", 45, "first touch of support"], ["H", 95, "high above level"], ["L", 5, "low below level"], ["T", 45, "retest from below"], ["E", 0, "continuation down"]], types: { S: "L", H: "H", L: "L", T: "H", E: "L" }, rel: [["C1", "H", "gt", "S", "drawn", true], ["C2", "L", "lt", "S", "drawn", true], ["C3", "T", "equal_within_tolerance", "S", "stated p12", true], ["C4", "E", "lt", "L", "drawn", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], labels: ["small label, unreadable"], place: { T: "SBR" }, detect: ["C1", "C2", "C3"], entry: ["Retest of the flipped level (stated in page 23 box, not labelled on this drawing)"], unresolved: ["Timeframe is not given by this drawing", "Small label under the schematic cannot be read", "SOURCE CONFLICT: text says upside; drawing breaks downward", "Tolerance for equal prices is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P13-D1", name: "Bearish QM", variant: "line_chart", page: 13, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["L0", 20, "earlier low"], ["LS", 70, "left shoulder high = QM level"], ["PB", 55, "pullback low"], ["HD", 95, "head"], ["BL", 5, "break low"], ["RT", 75, "return to level"]], types: { L0: "L", LS: "H", PB: "L", HD: "H", BL: "L", RT: "H" }, rel: [["C1", "LS", "gt", "L0", "drawn", true], ["C2", "PB", "lt", "LS", "drawn", true], ["C3", "HD", "gt", "LS", "stated p31", true], ["C4", "BL", "lt", "PB", "drawn", true], ["C5", "BL", "lt", "L0", "drawn", false], ["C6", "RT", "lt", "HD", "stated p31", true], ["C7", "RT", "gt", "LS", "drawn", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "Bearish QM" }], labels: ["Bearish QM", "blue down arrow at LS"], detect: ["C1", "C2", "C3", "C4", "C6"], entry: ["Short at the return to the LS level (arrow and level drawn; the word Entry is only on the candle version)"], unresolved: ["SOURCE CONFLICT: pages 31-32 text enters on the neckline break; this drawing labels Entry on the return to the level", "Timeframe is not given by this drawing", "Allowed overshoot above the level is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P13-D2", name: "Bearish QM", variant: "candlestick_chart", page: 13, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["LS", 65, "left shoulder = QM level"], ["PB", 45, "pullback low"], ["HD", 95, "head"], ["BL", 5, "break low"], ["RT", 70, "return, Entry"]], types: { LS: "H", PB: "L", HD: "H", BL: "L", RT: "H" }, rel: [["C1", "PB", "lt", "LS", "drawn", true], ["C2", "HD", "gt", "LS", "stated p31", true], ["C3", "BL", "lt", "PB", "drawn", true], ["C4", "RT", "lt", "HD", "stated p31", true], ["C5", "RT", "gt", "LS", "drawn", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "Bearish QM" }], labels: ["Bearish QM", "Entry"], place: { RT: "Entry" }, detect: ["C1", "C2", "C3", "C4"], entry: ["Entry label on the return to the level"], unresolved: ["Grey box above the level and blue box below it are unlabelled and have no anchors, so they are not drawn", "SOURCE CONFLICT: pages 31-32 text enters on the neckline break; this drawing labels Entry on the return to the level", "Timeframe is not given by this drawing", "Boxes resemble stop and target areas but carry no label or ratio", "Exact candle and price field that anchor the level are not stated", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P13-D3", name: "Bullish QM", variant: "line_chart", page: 13, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", tf: "2h (shift is spotted)", points: [["LS", 20, "left shoulder low = QM level"], ["H1", 70, "high marked as the shift"], ["HD", 10, "head"], ["BH", 95, "break high"], ["RT", 25, "return, Entry"]], types: { LS: "L", H1: "H", HD: "L", BH: "H", RT: "L" }, rel: [["C1", "H1", "gt", "LS", "drawn", true], ["C2", "HD", "lt", "LS", "drawn", true], ["C3", "BH", "gt", "H1", "drawn", true], ["C4", "RT", "gt", "HD", "drawn", true], ["C5", "RT", "equal_within_tolerance", "LS", "drawn", true]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QM level" }, { type: "horizontal", anchors: ["H1"], label: "a shift in market(qm) spotted on 2h timeframe" }], labels: ["a shift in market(qm) spotted on 2h timeframe", "Entry", "red up arrow"], place: { RT: "Entry" }, detect: ["C1", "C2", "C3", "C4", "C5"], entry: ["Entry label at the return toward the level"], unresolved: ["SOURCE CONFLICT: pages 31-32 text enters on the neckline break; this drawing labels Entry on the return to the level", "Tolerance for equal prices is not given", "Here the return stops short of the level; in ALC-P13-D1 it overshoots", "The H1 line is a short segment on the drawing; drawn as a level here", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P14-D1", name: "RESISTANCE - CLASSIA A (Classic A)", variant: "chart_pattern", page: 14, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["A", 95, "swing high = level"], ["TR", 20, "trough"], ["RT", 90, "retest peak"], ["BD", 5, "breakdown"]], types: { A: "H", TR: "L", RT: "H", BD: "L" }, rel: [["C1", "TR", "lt", "A", "drawn", true], ["C2", "RT.h", "gt", "A", "drawn", false], ["C3", "RT.c", "lt", "A", "drawn", true], ["C4", "BD", "lt", "TR.l", "drawn", false]], lines: [{ type: "horizontal", anchors: ["A"], label: "RESISTANCE" }], labels: ["RESISTANCE", "Chart pattern"], detect: ["C1", "C3"], unresolved: ["Page 14 text: more significant if bullish plus a LIQUIDITY SWEEP (strength note, not required)", "Timeframe is not given by this drawing", "No entry is labelled", "An earlier candle at the left edge is above the level, so 'highest point of the swing' needs a swing window that is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P14-D2", name: "RESISTANCE - CLASSIA A (Classic A)", variant: "line_graph_pattern", page: 14, dir: "bearish", binder: "pivots", verification: "traced_and_plotted", points: [["A", 95, "swing high = level"], ["TR", 20, "trough"], ["RT", 90, "retest peak"], ["BD", 5, "breakdown"]], types: { A: "H", TR: "L", RT: "H", BD: "L" }, rel: [["C1", "TR", "lt", "A", "drawn", true], ["C2", "RT", "lt", "A", "drawn", true], ["C3", "BD", "lt", "TR", "drawn", false]], lines: [{ type: "horizontal", anchors: ["A"], label: "RESISTANCE" }], labels: ["RESISTANCE", "Line graph pattern"], detect: ["C1", "C2"], unresolved: ["Page 14 text: more significant if bullish plus a LIQUIDITY SWEEP (strength note, not required)", "Timeframe is not given by this drawing", "No entry is labelled", "Tolerance for equal prices is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P15-D1", name: "SUPPORT - CLASSIC V", variant: "chart_pattern", page: 15, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", points: [["V", 5, "swing low = level"], ["PK", 70, "peak"], ["RT", 25, "retest wick"], ["E", 95, "continuation"]], types: { V: "L", PK: "H", RT: "L", E: "H" }, rel: [["C1", "PK", "gt", "V", "drawn", true], ["C2", "RT.l", "lt", "V", "drawn", false], ["C3", "RT.c", "gt", "V", "drawn", true], ["C4", "E", "gt", "PK", "drawn", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "SUPPORT" }], labels: ["SUPPORT", "Classic chart pattern"], detect: ["C1", "C3"], unresolved: ["Page 15 text: glide pattern + LIQUIDITY SWEEP gives greater profitability (not required)", "Timeframe is not given by this drawing", "No entry is labelled", "'Glide pattern' is not defined on this page", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P15-D2", name: "SUPPORT - CLASSIC V", variant: "line_chart", page: 15, dir: "bullish", binder: "pivots", verification: "traced_and_plotted", points: [["V", 5, "swing low = level"], ["PK", 70, "peak"], ["RT", 25, "higher low"], ["E", 95, "continuation"]], types: { V: "L", PK: "H", RT: "L", E: "H" }, rel: [["C1", "PK", "gt", "V", "drawn", true], ["C2", "RT", "gt", "V", "drawn", true], ["C3", "E", "gt", "PK", "drawn", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "SUPPORT" }], labels: ["SUPPORT", "Line chart"], detect: ["C1", "C2"], unresolved: ["Page 15 text: glide pattern + LIQUIDITY SWEEP gives greater profitability (not required)", "Timeframe is not given by this drawing", "No entry is labelled", "Tolerance for equal prices is not given", "No invalidation rule is given by this drawing"] },
    { id: "ALC-P17-D1", name: "Trendline with SNR, inset key", variant: "candle", page: 17, dir: "bearish", binder: "pivots", points: [["R1", 80], ["L1", 50], ["R2", 55], ["L2", 5]], rel: [["C1", "R2", "lt", "R1", "drawn", true], ["C2", "L1", "lt", "R1", "observed_swing_order", false], ["C3", "R2", "gt", "L1", "observed_swing_order", false], ["C4", "L2", "lt", "R2", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R1"], label: "SNR" }, { type: "horizontal", anchors: ["R2"], label: "SNR" }, { type: "trendline", anchors: ["R1", "R2"], label: "TL" }], labels: ["SNR", "TL", "For Resistance (A) focus on close of bullish candle", "For Support level (V) focus on close of bearish candle"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P17-D2", name: "Support candle pair on trendline", variant: "candle", page: 17, dir: "bullish", binder: "candles", points: [["C1o", 35], ["C1c", 25], ["C2o", 25], ["C2c", 90]], fields: { C1o: [0, "o"], C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"] }, rel: [["C1", "C1c", "equal_within_tolerance", "C2o", "drawn", true], ["C2", "C2c", "gt", "C2o", "drawn", true], ["C3", "C1c", "lt", "C1o", "observed_swing_order", false], ["C4", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C5", "C2c", "gt", "C2o", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "Support" }, { type: "trendline", anchors: ["C1c"], label: "TL" }], labels: ["SNR", "Support", "TL"], place: { C1c: "SNR" }, detect: ["C1", "C2"], unresolved: ["Second trendline anchor not marked", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P17-D3", name: "Rising SNR sequence on trendline", variant: "candle", page: 17, dir: "bullish", binder: "pivots", points: [["S1", 10], ["m1", 45], ["S2", 50], ["m2", 70], ["S3", 75], ["m3", 95]], types: { S1: "L", m1: "H", S2: "L", m2: "H", S3: "L", m3: "H" }, rel: [["C1", "S2", "gt", "S1", "drawn", true], ["C2", "S3", "gt", "S2", "drawn", true], ["C3", "S3", "on_line_within_tolerance", ["S1", "S2"], "drawn", true], ["C4", "m1", "gt", "S1", "observed_swing_order", false], ["C5", "S2", "gt", "m1", "observed_swing_order", false], ["C6", "m2", "gt", "S2", "observed_swing_order", false], ["C7", "S3", "gt", "m2", "observed_swing_order", false], ["C8", "m3", "gt", "S3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["S1", "S2", "S3"], label: "TL" }, { type: "horizontal", anchors: ["S1"], label: "SNR" }, { type: "horizontal", anchors: ["S2"], label: "SNR" }, { type: "horizontal", anchors: ["S3"], label: "SNR" }], labels: ["SNR", "TL"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P17-D4", name: "Rising line-chart V sequence", variant: "line", page: 17, dir: "bullish", binder: "pivots", points: [["a", 30], ["S1", 10], ["b", 40], ["c", 60], ["S2", 45], ["d", 70], ["e", 95], ["S3", 80], ["f", 100]], types: { a: "H", S1: "L", b: "H", c: "H", S2: "L", d: "H", e: "H", S3: "L", f: "H" }, rel: [["C1", "S2", "gt", "S1", "drawn", true], ["C2", "S3", "gt", "S2", "drawn", true], ["C3", "S3", "on_line_within_tolerance", ["S1", "S2"], "drawn", true], ["C4", "S1", "lt", "a", "observed_swing_order", false], ["C5", "b", "gt", "S1", "observed_swing_order", false], ["C6", "c", "gt", "b", "observed_swing_order", false], ["C7", "S2", "lt", "c", "observed_swing_order", false], ["C8", "d", "gt", "S2", "observed_swing_order", false], ["C9", "e", "gt", "d", "observed_swing_order", false], ["C10", "S3", "lt", "e", "observed_swing_order", false], ["C11", "f", "gt", "S3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["S1", "S2", "S3"], label: "TL" }], labels: ["SNR", "TL"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P17-D5", name: "Resistance candle pair on trendline", variant: "candle", page: 17, dir: "bearish", binder: "candles", points: [["C1o", 25], ["C1c", 70], ["C2o", 70], ["C2c", 5]], fields: { C1o: [0, "o"], C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"] }, rel: [["C1", "C1c", "equal_within_tolerance", "C2o", "drawn", true], ["C2", "C2c", "lt", "C2o", "drawn", true], ["C3", "C1c", "gt", "C1o", "observed_swing_order", false], ["C4", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C5", "C2c", "lt", "C2o", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "Resistance" }, { type: "trendline", anchors: ["C1c"], label: "TL" }], labels: ["SNR", "Resistance", "TL"], place: { C1c: "SNR" }, detect: ["C1", "C2"], unresolved: ["Second trendline anchor not marked", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P17-D6", name: "Falling SNR sequence on trendline", variant: "candle", page: 17, dir: "bearish", binder: "pivots", points: [["R1", 85], ["m1", 60], ["R2", 55], ["m2", 30], ["R3", 28], ["m3", 5]], types: { R1: "H", m1: "L", R2: "H", m2: "L", R3: "H", m3: "L" }, rel: [["C1", "R2", "lt", "R1", "drawn", true], ["C2", "R3", "lt", "R2", "drawn", true], ["C3", "R3", "on_line_within_tolerance", ["R1", "R2"], "drawn", true], ["C4", "m1", "lt", "R1", "observed_swing_order", false], ["C5", "R2", "lt", "m1", "observed_swing_order", false], ["C6", "m2", "lt", "R2", "observed_swing_order", false], ["C7", "R3", "lt", "m2", "observed_swing_order", false], ["C8", "m3", "lt", "R3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["R1", "R2", "R3"], label: "TL" }, { type: "horizontal", anchors: ["R1"], label: "SNR" }, { type: "horizontal", anchors: ["R2"], label: "SNR" }, { type: "horizontal", anchors: ["R3"], label: "SNR" }], labels: ["SNR", "TL"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P17-D7", name: "Falling line-chart A sequence", variant: "line", page: 17, dir: "bearish", binder: "pivots", points: [["R1", 85], ["a", 55], ["R2", 55], ["b", 30], ["R3", 30], ["c", 5]], types: { R1: "H", a: "L", R2: "H", b: "L", R3: "H", c: "L" }, rel: [["C1", "R2", "lt", "R1", "drawn", true], ["C2", "R3", "lt", "R2", "drawn", true], ["C3", "R3", "on_line_within_tolerance", ["R1", "R2"], "drawn", true], ["C4", "a", "lt", "R1", "observed_swing_order", false], ["C5", "R2", "equal_within_tolerance", "a", "observed_swing_order", false], ["C6", "b", "lt", "R2", "observed_swing_order", false], ["C7", "R3", "equal_within_tolerance", "b", "observed_swing_order", false], ["C8", "c", "lt", "R3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["R1", "R2", "R3"], label: "TL" }], labels: ["SNR", "TL"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P19-D1", name: "OCL chart pattern", variant: "chart", page: 19, dir: "bearish", binder: "pivots", points: [["a", 40], ["H", 100], ["o", 75], ["b", 35], ["r", 75], ["c", 5]], rel: [["C1", "o", "lt", "H", "drawn", true], ["C2", "r", "equal_within_tolerance", "o", "drawn", true], ["C3", "H", "gt", "a", "observed_swing_order", false], ["C4", "o", "lt", "H", "observed_swing_order", false], ["C5", "b", "lt", "o", "observed_swing_order", false], ["C6", "r", "gt", "b", "observed_swing_order", false], ["C7", "c", "lt", "r", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["o"], label: "OCL" }], labels: ["Chart Pattern", "OCL"], detect: ["C1", "C2"], unresolved: ["o is the OCL (open/close) level; the extract does not name its candle, so o is bound to a swing point", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P20-D5", name: "H4 plus 2H buy", variant: "schematic", page: 20, dir: "bullish", binder: "pivots", tf: "H4 and 2H", cm: true, points: [["a", 10], ["R", 50], ["p", 35], ["B", 90], ["T", 52], ["E", 95]], rel: [["C1", "B", "gt", "R", "drawn", true], ["C2", "T", "equal_within_tolerance", "R", "drawn", true], ["C3", "R", "gt", "a", "observed_swing_order", false], ["C4", "p", "lt", "R", "observed_swing_order", false], ["C5", "B", "gt", "p", "observed_swing_order", false], ["C6", "T", "lt", "B", "observed_swing_order", false], ["C7", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RESISTANCE" }], labels: ["RESISTANCE", "BREAKOUT", "RBS", "Buy"], place: { B: "BREAKOUT", T: "RBS" }, detect: ["C1", "C2"], entry: ["Buy at RBS retest"], unresolved: ["Drawn across H4 and 2H; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P20-D6", name: "H4 plus 2H sell", variant: "schematic", page: 20, dir: "bearish", binder: "pivots", tf: "H4 and 2H", cm: true, points: [["a", 90], ["S", 50], ["p", 65], ["B", 10], ["T", 48], ["E", 5]], rel: [["C1", "B", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "drawn", true], ["C3", "S", "lt", "a", "observed_swing_order", false], ["C4", "p", "gt", "S", "observed_swing_order", false], ["C5", "B", "lt", "p", "observed_swing_order", false], ["C6", "T", "gt", "B", "observed_swing_order", false], ["C7", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SUPPORT" }], labels: ["SUPPORT", "BREAKOUT", "SBR", "Sell", "RBS = Resistance becomes Support", "SBR = Support becomes Resistance"], place: { B: "BREAKOUT", T: "SBR" }, detect: ["C1", "C2"], entry: ["Sell at SBR retest"], unresolved: ["Drawn across H4 and 2H; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P21-D1", name: "SBR", variant: "candle", page: 21, dir: "bearish", binder: "pivots", points: [["h", 95], ["S", 50], ["H", 70], ["L", 10], ["T", 50], ["E", 0]], rel: [["C1", "L", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "stated p21", true], ["C3", "E", "lt", "T", "drawn", true], ["C4", "S", "lt", "h", "observed_swing_order", false], ["C5", "H", "gt", "S", "observed_swing_order", false], ["C6", "L", "lt", "H", "observed_swing_order", false], ["C7", "T", "gt", "L", "observed_swing_order", false], ["C8", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], labels: ["SBR", "SUPPORT BECOMES RESISTANCE - SBR"], place: { T: "SBR" }, detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P21-D2", name: "SBR", variant: "line", page: 21, dir: "bearish", binder: "pivots", points: [["a", 40], ["H", 95], ["S", 52], ["H2", 80], ["L", 15], ["T", 52], ["E", 20]], rel: [["C1", "L", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "stated p21", true], ["C3", "H", "gt", "a", "observed_swing_order", false], ["C4", "S", "lt", "H", "observed_swing_order", false], ["C5", "H2", "gt", "S", "observed_swing_order", false], ["C6", "L", "lt", "H2", "observed_swing_order", false], ["C7", "T", "gt", "L", "observed_swing_order", false], ["C8", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], labels: ["SBR", "Line chart"], place: { T: "SBR" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P22-D1", name: "RBS", variant: "candle", page: 22, dir: "bullish", binder: "pivots", points: [["a", 10], ["R", 45], ["p", 30], ["H", 80], ["T", 45], ["E", 100]], rel: [["C1", "H", "gt", "R", "drawn", true], ["C2", "T", "equal_within_tolerance", "R", "stated p22", true], ["C3", "R", "gt", "a", "observed_swing_order", false], ["C4", "p", "lt", "R", "observed_swing_order", false], ["C5", "H", "gt", "p", "observed_swing_order", false], ["C6", "T", "lt", "H", "observed_swing_order", false], ["C7", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS" }], labels: ["RBS", "Chart Pattern", "similar to Breaker Block"], place: { T: "RBS" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P22-D2", name: "RBS", variant: "line", page: 22, dir: "bullish", binder: "pivots", points: [["a", 5], ["R", 45], ["L", 20], ["H", 80], ["T", 45], ["E", 100]], rel: [["C1", "L", "lt", "R", "drawn", true], ["C2", "H", "gt", "R", "drawn", true], ["C3", "T", "equal_within_tolerance", "R", "stated p22", true], ["C4", "R", "gt", "a", "observed_swing_order", false], ["C5", "L", "lt", "R", "observed_swing_order", false], ["C6", "H", "gt", "L", "observed_swing_order", false], ["C7", "T", "lt", "H", "observed_swing_order", false], ["C8", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS" }], labels: ["RBS", "Line chart pattern"], place: { T: "RBS" }, detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P23-D4", name: "SBR sell candle example", variant: "real_candle", page: 23, dir: "bearish", binder: "pivots", points: [["a", 80], ["S", 55], ["h", 95], ["B", 20], ["p", 35], ["E", 5]], rel: [["C1", "B", "lt", "S", "drawn", true], ["C2", "S", "lt", "a", "observed_swing_order", false], ["C3", "h", "gt", "S", "observed_swing_order", false], ["C4", "B", "lt", "h", "observed_swing_order", false], ["C5", "p", "gt", "B", "observed_swing_order", false], ["C6", "E", "lt", "p", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR (SELL)" }], labels: ["SBR (SELL)"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P24-D1", name: "Classical resistance, single candle touch", variant: "candle", page: 24, dir: "bearish", binder: "candles", cm: true, points: [["C1c", 70], ["C2o", 70], ["h", 85], ["c", 30]], fields: { C1c: [0, "c"], C2o: [1, "o"], h: [1, "h"], c: [1, "c"] }, rel: [["C1", "h", "gt", "C1c", "drawn", true], ["C2", "c", "lt", "C1c", "drawn", true], ["C3", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C4", "h", "gt", "C2o", "observed_swing_order", false], ["C5", "c", "lt", "h", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "SnR Level" }], labels: ["SnR Level", "PRICE REJECTION", "RESISTANCE"], place: { h: "PRICE REJECTION" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D2", name: "Classical support, single candle touch", variant: "candle", page: 24, dir: "bullish", binder: "candles", cm: true, points: [["C1c", 30], ["C2o", 30], ["l", 10], ["c", 60]], fields: { C1c: [0, "c"], C2o: [1, "o"], l: [1, "l"], c: [1, "c"] }, rel: [["C1", "l", "lt", "C1c", "drawn", true], ["C2", "c", "gt", "C1c", "drawn", true], ["C3", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C4", "l", "lt", "C2o", "observed_swing_order", false], ["C5", "c", "gt", "l", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "SnR Level" }], labels: ["SnR Level", "SNR", "PRICE REJECTION", "SUPPORT"], place: { l: "PRICE REJECTION" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D5", name: "Regular SNR resistance", variant: "line", page: 24, dir: "bearish", binder: "pivots", cm: true, points: [["a", 10], ["A", 90], ["b", 40], ["m", 65], ["c", 45], ["B", 90], ["E", 5]], rel: [["C1", "B", "equal_within_tolerance", "A", "drawn", true], ["C2", "E", "lt", "b", "drawn", true], ["C3", "A", "gt", "a", "observed_swing_order", false], ["C4", "b", "lt", "A", "observed_swing_order", false], ["C5", "m", "gt", "b", "observed_swing_order", false], ["C6", "c", "lt", "m", "observed_swing_order", false], ["C7", "B", "gt", "c", "observed_swing_order", false], ["C8", "E", "lt", "B", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["A"], label: "REGULAR SNR" }], labels: ["REGULAR SNR", "yellow marker"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D6", name: "Regular SNR support", variant: "line", page: 24, dir: "bullish", binder: "pivots", cm: true, points: [["a", 90], ["V", 10], ["b", 60], ["m", 35], ["c", 65], ["W", 10], ["E", 95]], rel: [["C1", "W", "equal_within_tolerance", "V", "drawn", true], ["C2", "E", "gt", "c", "drawn", true], ["C3", "V", "lt", "a", "observed_swing_order", false], ["C4", "b", "gt", "V", "observed_swing_order", false], ["C5", "m", "lt", "b", "observed_swing_order", false], ["C6", "c", "gt", "m", "observed_swing_order", false], ["C7", "W", "lt", "c", "observed_swing_order", false], ["C8", "E", "gt", "W", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "REGULAR SNR" }], labels: ["REGULAR SNR", "pink marker"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D7", name: "Breakout flipped SNR, RBS", variant: "line", page: 24, dir: "bullish", binder: "pivots", cm: true, points: [["a", 10], ["R", 45], ["L", 30], ["B", 75], ["m", 55], ["T", 45], ["E", 100]], types: { m: "L" }, rel: [["C1", "B", "gt", "R", "drawn", true], ["C2", "T", "equal_within_tolerance", "R", "drawn", true], ["C3", "R", "gt", "a", "observed_swing_order", false], ["C4", "L", "lt", "R", "observed_swing_order", false], ["C5", "B", "gt", "L", "observed_swing_order", false], ["C6", "m", "lt", "B", "observed_swing_order", false], ["C7", "T", "lt", "m", "observed_swing_order", false], ["C8", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "BREAKOUT (FLIPPED SNR)" }], labels: ["BREAKOUT (FLIPPED SNR)", "RBS", "black up arrow"], place: { T: "RBS" }, detect: ["C1", "C2"], entry: ["Buy at retest arrow"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D8", name: "Breakout flipped SNR, SBR", variant: "line", page: 24, dir: "bearish", binder: "pivots", cm: true, points: [["a", 90], ["S", 55], ["H", 75], ["L", 25], ["m", 40], ["T", 55], ["E", 0]], types: { m: "H" }, rel: [["C1", "L", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "drawn", true], ["C3", "S", "lt", "a", "observed_swing_order", false], ["C4", "H", "gt", "S", "observed_swing_order", false], ["C5", "L", "lt", "H", "observed_swing_order", false], ["C6", "m", "gt", "L", "observed_swing_order", false], ["C7", "T", "gt", "m", "observed_swing_order", false], ["C8", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], labels: ["SBR", "red down arrow"], place: { T: "SBR" }, detect: ["C1", "C2"], entry: ["Sell at retest arrow"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D9", name: "Head and shoulder QML bearish", variant: "line", page: 24, dir: "bearish", binder: "pivots", cm: true, points: [["a", 10], ["LS", 65], ["p", 30], ["HD", 95], ["q", 15], ["RS", 65], ["E", 0]], rel: [["C1", "HD", "gt", "LS", "drawn", true], ["C2", "q", "lt", "p", "drawn", true], ["C3", "RS", "equal_within_tolerance", "LS", "drawn", true], ["C4", "E", "lt", "q", "drawn", true], ["C5", "LS", "gt", "a", "observed_swing_order", false], ["C6", "p", "lt", "LS", "observed_swing_order", false], ["C7", "HD", "gt", "p", "observed_swing_order", false], ["C8", "q", "lt", "HD", "observed_swing_order", false], ["C9", "RS", "gt", "q", "observed_swing_order", false], ["C10", "E", "lt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["LS", "H", "RS", "QML", "HEAD AND SHOULDER (QML)"], place: { LS: "LS", HD: "H", RS: "RS" }, detect: ["C1", "C2", "C3", "C4"], entry: ["At RS touching QML"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D10", name: "Head and shoulder QML bullish", variant: "line", page: 24, dir: "bullish", binder: "pivots", cm: true, points: [["a", 90], ["LS", 35], ["p", 65], ["HD", 5], ["q", 80], ["RS", 35], ["E", 100]], rel: [["C1", "HD", "lt", "LS", "drawn", true], ["C2", "q", "gt", "p", "drawn", true], ["C3", "RS", "equal_within_tolerance", "LS", "drawn", true], ["C4", "E", "gt", "q", "drawn", true], ["C5", "LS", "lt", "a", "observed_swing_order", false], ["C6", "p", "gt", "LS", "observed_swing_order", false], ["C7", "HD", "lt", "p", "observed_swing_order", false], ["C8", "q", "gt", "HD", "observed_swing_order", false], ["C9", "RS", "lt", "q", "observed_swing_order", false], ["C10", "E", "gt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["LS", "H", "RS", "QML"], place: { LS: "LS", HD: "H", RS: "RS" }, detect: ["C1", "C2", "C3", "C4"], entry: ["At RS touching QML"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D11", name: "Regular resistance candle version", variant: "candle", page: 24, dir: "bearish", binder: "pivots", cm: true, points: [["R", 70], ["a", 20], ["b", 40], ["c", 30], ["T", 70]], rel: [["C1", "T", "equal_within_tolerance", "R", "drawn", true], ["C2", "a", "lt", "R", "observed_swing_order", false], ["C3", "b", "gt", "a", "observed_swing_order", false], ["C4", "c", "lt", "b", "observed_swing_order", false], ["C5", "T", "gt", "c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "orange marker" }], labels: ["orange marker"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D12", name: "Regular support candle version", variant: "candle", page: 24, dir: "bullish", binder: "pivots", cm: true, points: [["S", 30], ["a", 80], ["b", 65], ["c", 45], ["T", 30]], types: { b: "H", c: "L" }, rel: [["C1", "T", "equal_within_tolerance", "S", "drawn", true], ["C2", "a", "gt", "S", "observed_swing_order", false], ["C3", "b", "lt", "a", "observed_swing_order", false], ["C4", "c", "lt", "b", "observed_swing_order", false], ["C5", "T", "lt", "c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "orange marker" }], labels: ["orange marker"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D13", name: "RBS candle version", variant: "candle", page: 24, dir: "bullish", binder: "pivots", cm: true, points: [["a", 5], ["R", 45], ["p", 80], ["m", 55], ["T", 45], ["E", 95]], types: { p: "H" }, rel: [["C1", "p", "gt", "R", "drawn", true], ["C2", "T", "equal_within_tolerance", "R", "drawn", true], ["C3", "R", "gt", "a", "observed_swing_order", false], ["C4", "p", "gt", "R", "observed_swing_order", false], ["C5", "m", "lt", "p", "observed_swing_order", false], ["C6", "T", "lt", "m", "observed_swing_order", false], ["C7", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "orange marker" }], labels: ["orange marker"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D14", name: "SBR candle version", variant: "candle", page: 24, dir: "bearish", binder: "pivots", cm: true, points: [["a", 95], ["S", 65], ["p", 25], ["T", 65], ["E", 5]], rel: [["C1", "p", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "drawn", true], ["C3", "S", "lt", "a", "observed_swing_order", false], ["C4", "p", "lt", "S", "observed_swing_order", false], ["C5", "T", "gt", "p", "observed_swing_order", false], ["C6", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "orange marker" }], labels: ["orange marker"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D15", name: "QML bearish candle version", variant: "candle", page: 24, dir: "bearish", binder: "pivots", cm: true, points: [["a", 30], ["LS", 70], ["p", 45], ["HD", 95], ["q", 20], ["RS", 70], ["E", 0]], rel: [["C1", "HD", "gt", "LS", "drawn", true], ["C2", "q", "lt", "p", "drawn", true], ["C3", "RS", "equal_within_tolerance", "LS", "drawn", true], ["C4", "LS", "gt", "a", "observed_swing_order", false], ["C5", "p", "lt", "LS", "observed_swing_order", false], ["C6", "HD", "gt", "p", "observed_swing_order", false], ["C7", "q", "lt", "HD", "observed_swing_order", false], ["C8", "RS", "gt", "q", "observed_swing_order", false], ["C9", "E", "lt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["orange marker"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P24-D16", name: "QML bullish candle version", variant: "candle", page: 24, dir: "bullish", binder: "pivots", cm: true, points: [["a", 70], ["LS", 35], ["p", 65], ["HD", 5], ["q", 90], ["RS", 35], ["E", 100]], rel: [["C1", "HD", "lt", "LS", "drawn", true], ["C2", "q", "gt", "p", "drawn", true], ["C3", "RS", "equal_within_tolerance", "LS", "drawn", true], ["C4", "LS", "lt", "a", "observed_swing_order", false], ["C5", "p", "gt", "LS", "observed_swing_order", false], ["C6", "HD", "lt", "p", "observed_swing_order", false], ["C7", "q", "gt", "HD", "observed_swing_order", false], ["C8", "RS", "lt", "q", "observed_swing_order", false], ["C9", "E", "gt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["orange markers"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P26-D4", name: "HTF SNR reversal with LTF breakout, bullish", variant: "line", page: 26, dir: "bullish", binder: "pivots", tf: "HTF to LTF", cm: true, points: [["a", 100], ["b", 60], ["S", 5], ["h", 30], ["l", 12], ["B", 55]], types: { b: "L" }, rel: [["C1", "B", "gt", "h", "drawn", true], ["C2", "l", "gt", "S", "drawn", true], ["C3", "b", "lt", "a", "observed_swing_order", false], ["C4", "S", "lt", "b", "observed_swing_order", false], ["C5", "h", "gt", "S", "observed_swing_order", false], ["C6", "l", "lt", "h", "observed_swing_order", false], ["C7", "B", "gt", "l", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "HTF SNR" }], labels: ["HTF SNR", "LTF BREAKOUT"], place: { B: "LTF BREAKOUT" }, detect: ["C1", "C2"], unresolved: ["Drawn across two timeframes; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P26-D5", name: "HTF SNR reversal with LTF breakout, bearish", variant: "line", page: 26, dir: "bearish", binder: "pivots", tf: "HTF to LTF", cm: true, points: [["a", 0], ["b", 40], ["R", 100], ["l", 70], ["h", 88], ["B", 45]], types: { b: "H" }, rel: [["C1", "B", "lt", "l", "drawn", true], ["C2", "h", "lt", "R", "drawn", true], ["C3", "b", "gt", "a", "observed_swing_order", false], ["C4", "R", "gt", "b", "observed_swing_order", false], ["C5", "l", "lt", "R", "observed_swing_order", false], ["C6", "h", "gt", "l", "observed_swing_order", false], ["C7", "B", "lt", "h", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "HTF SNR" }], labels: ["HTF SNR", "LTF BREAKOUT"], place: { B: "LTF BREAKOUT" }, detect: ["C1", "C2"], unresolved: ["Drawn across two timeframes; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P28-D1", name: "Uptrend entry using trendline, line", variant: "real_line", page: 28, dir: "bullish", binder: "pivots", tf: "1H entry", cm: true, points: [["a", 30], ["H1", 80], ["p", 45], ["H2", 55], ["S", 40], ["B", 65], ["T", 42], ["E", 100]], rel: [["C1", "H2", "lt", "H1", "drawn", true], ["C2", "B", "gt", "H2", "drawn", true], ["C3", "T", "equal_within_tolerance", "S", "stated p28", true], ["C4", "H1", "gt", "a", "observed_swing_order", false], ["C5", "p", "lt", "H1", "observed_swing_order", false], ["C6", "H2", "gt", "p", "observed_swing_order", false], ["C7", "S", "lt", "H2", "observed_swing_order", false], ["C8", "B", "gt", "S", "observed_swing_order", false], ["C9", "T", "lt", "B", "observed_swing_order", false], ["C10", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["H1", "H2"], label: "trendline confirmation" }, { type: "horizontal", anchors: ["S"], label: "OCL for sniper entry" }], labels: ["refine your entry to open/close level or RBS", "OCL for sniper entry", "trendline confirmation to confirm your key level", "second line for stoploss level"], detect: ["C1", "C2", "C3"], entry: ["Buy at OCL retest; drop to 1H"], unresolved: ["Stop distance not given", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P28-D2", name: "Uptrend entry using trendline, candles", variant: "real_candle", page: 28, dir: "bullish", binder: "pivots", tf: "1H entry", cm: true, points: [["a", 10], ["H1", 70], ["p", 45], ["H2", 55], ["S", 40], ["B", 65], ["T", 42], ["E", 100]], rel: [["C1", "H2", "lt", "H1", "drawn", true], ["C2", "B", "gt", "H2", "drawn", true], ["C3", "T", "equal_within_tolerance", "S", "stated p28", true], ["C4", "H1", "gt", "a", "observed_swing_order", false], ["C5", "p", "lt", "H1", "observed_swing_order", false], ["C6", "H2", "gt", "p", "observed_swing_order", false], ["C7", "S", "lt", "H2", "observed_swing_order", false], ["C8", "B", "gt", "S", "observed_swing_order", false], ["C9", "T", "lt", "B", "observed_swing_order", false], ["C10", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["H1", "H2"], label: "trendline confirmation" }, { type: "horizontal", anchors: ["S"], label: "OCL for sniper entry" }], labels: ["same callouts as line version"], detect: ["C1", "C2", "C3"], entry: ["Buy at OCL retest; drop to 1H"], unresolved: ["Stop distance not given", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P30-D1", name: "QML bearish", variant: "candle", page: 30, dir: "bearish", binder: "pivots", points: [["a", 35], ["LS", 70], ["p", 50], ["HD", 100], ["q", 25], ["RS", 68], ["E", 0]], rel: [["C1", "HD", "gt", "LS", "stated p31", true], ["C2", "q", "lt", "p", "drawn", true], ["C3", "RS", "lt", "HD", "stated p31", true], ["C4", "LS", "gt", "a", "observed_swing_order", false], ["C5", "p", "lt", "LS", "observed_swing_order", false], ["C6", "HD", "gt", "p", "observed_swing_order", false], ["C7", "q", "lt", "HD", "observed_swing_order", false], ["C8", "RS", "gt", "q", "observed_swing_order", false], ["C9", "E", "lt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QM" }], labels: ["QM", "Chart pattern"], detect: ["C1", "C2", "C3"], unresolved: ["QM entry conflict: return to level (p13) versus neckline break (pp31-32)", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P30-D2", name: "QML bearish", variant: "line", page: 30, dir: "bearish", binder: "pivots", points: [["a", 30], ["LS", 70], ["p", 50], ["HD", 95], ["q", 20], ["RS", 68], ["E", 5]], rel: [["C1", "HD", "gt", "LS", "stated p31", true], ["C2", "q", "lt", "p", "drawn", true], ["C3", "RS", "lt", "HD", "stated p31", true], ["C4", "LS", "gt", "a", "observed_swing_order", false], ["C5", "p", "lt", "LS", "observed_swing_order", false], ["C6", "HD", "gt", "p", "observed_swing_order", false], ["C7", "q", "lt", "HD", "observed_swing_order", false], ["C8", "RS", "gt", "q", "observed_swing_order", false], ["C9", "E", "lt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["QML", "Line graph pattern"], detect: ["C1", "C2", "C3"], unresolved: ["QM entry conflict: return to level (p13) versus neckline break (pp31-32)", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P31-D1", name: "QML reversal bullish", variant: "candle", page: 31, dir: "bullish", binder: "pivots", points: [["a", 40], ["LS", 35], ["HD", 10], ["b", 70], ["RT", 35], ["E", 100]], types: { LS: "L" }, rel: [["C1", "HD", "lt", "LS", "drawn", true], ["C2", "b", "gt", "LS", "drawn", true], ["C3", "RT", "equal_within_tolerance", "LS", "drawn", true], ["C4", "LS", "lt", "a", "observed_swing_order", false], ["C5", "HD", "lt", "LS", "observed_swing_order", false], ["C6", "b", "gt", "HD", "observed_swing_order", false], ["C7", "RT", "lt", "b", "observed_swing_order", false], ["C8", "E", "gt", "RT", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["QML", "Reversal Chart Pattern"], detect: ["C1", "C2", "C3"], unresolved: ["Left shoulder candle not labelled", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P31-D2", name: "QML reversal bullish", variant: "line", page: 31, dir: "bullish", binder: "pivots", points: [["a", 75], ["HD", 0], ["LS", 35], ["p", 40], ["RT", 30], ["E", 100]], types: { LS: "L" }, rel: [["C1", "HD", "lt", "LS", "drawn", true], ["C2", "E", "gt", "a", "drawn", true], ["C3", "HD", "lt", "a", "observed_swing_order", false], ["C4", "LS", "gt", "HD", "observed_swing_order", false], ["C5", "p", "gt", "LS", "observed_swing_order", false], ["C6", "RT", "lt", "p", "observed_swing_order", false], ["C7", "E", "gt", "RT", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QML" }], labels: ["QML", "Line chart"], detect: ["C1", "C2"], unresolved: ["Order of left shoulder and head differs from a textbook QM; kept as drawn", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P36-D1", name: "Market structure sequence", variant: "schematic", page: 36, dir: "neutral", binder: "pivots", points: [["s", 10], ["H", 40], ["L", 20], ["HH1", 60], ["HL1", 35], ["HH2", 72], ["HL2", 48], ["HH3", 95], ["LL1", 30], ["LH1", 68], ["LL2", 18], ["LH2", 55], ["E", 5]], rel: [["C1", "HH1", "gt", "H", "stated p37", true], ["C2", "HL1", "gt", "L", "stated p37", true], ["C3", "HL2", "gt", "HL1", "stated p37", true], ["C4", "LL1", "lt", "HL2", "stated p37", true], ["C5", "LH1", "lt", "HH3", "stated p37", true], ["C6", "LL2", "lt", "LL1", "stated p37", true], ["C7", "H", "gt", "s", "observed_swing_order", false], ["C8", "L", "lt", "H", "observed_swing_order", false], ["C9", "HH1", "gt", "L", "observed_swing_order", false], ["C10", "HL1", "lt", "HH1", "observed_swing_order", false], ["C11", "HH2", "gt", "HL1", "observed_swing_order", false], ["C12", "HL2", "lt", "HH2", "observed_swing_order", false], ["C13", "HH3", "gt", "HL2", "observed_swing_order", false], ["C14", "LL1", "lt", "HH3", "observed_swing_order", false], ["C15", "LH1", "gt", "LL1", "observed_swing_order", false], ["C16", "LL2", "lt", "LH1", "observed_swing_order", false], ["C17", "LH2", "gt", "LL2", "observed_swing_order", false], ["C18", "E", "lt", "LH2", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["H"], label: "BOS" }, { type: "horizontal", anchors: ["HH1"], label: "BOS" }, { type: "horizontal", anchors: ["HL2"], label: "CHOCH" }, { type: "horizontal", anchors: ["LL1"], label: "BOS" }, { type: "horizontal", anchors: ["LL2"], label: "BOS" }], labels: ["H", "L", "HH", "HL", "LH", "LL", "BOS", "CHOCH"], place: { H: "H", L: "L", HH1: "HH", HL1: "HL", HH2: "HH", HL2: "HL", HH3: "HH", LL1: "LL", LH1: "LH", LL2: "LL", LH2: "LH" }, detect: ["C1", "C2", "C3", "C4", "C5", "C6"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P36-D2", name: "Market structure on candles", variant: "chart", page: 36, dir: "neutral", binder: "pivots", points: [["s", 10], ["H", 30], ["L", 15], ["HH", 65], ["HL", 40], ["K", 100], ["LL", 5]], rel: [["C1", "HH", "gt", "H", "drawn", true], ["C2", "K", "gt", "HH", "drawn", true], ["C3", "LL", "lt", "HL", "drawn", true], ["C4", "H", "gt", "s", "observed_swing_order", false], ["C5", "L", "lt", "H", "observed_swing_order", false], ["C6", "HH", "gt", "L", "observed_swing_order", false], ["C7", "HL", "lt", "HH", "observed_swing_order", false], ["C8", "K", "gt", "HL", "observed_swing_order", false], ["C9", "LL", "lt", "K", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["H"], label: "BOS" }, { type: "horizontal", anchors: ["HH"], label: "BOS" }, { type: "horizontal", anchors: ["K"], label: "KEY/POI" }], labels: ["H", "L", "HH", "HL", "BOS", "CHOCH", "KEY/POI"], place: { H: "H", L: "L", HH: "HH", HL: "HL", K: "KEY/POI", LL: "CHOCH" }, detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P38-D1", name: "Valid pullback uptrend", variant: "candle", page: 38, dir: "bullish", binder: "pivots", points: [["a", 65], ["P1", 70], ["P2", 30], ["P3", 72], ["E", 100]], rel: [["C1", "P3", "gt", "P1", "stated p38", true], ["C2", "P2", "lt", "P1", "drawn", true], ["C3", "P1", "gt", "a", "observed_swing_order", false], ["C4", "P2", "lt", "P1", "observed_swing_order", false], ["C5", "P3", "gt", "P2", "observed_swing_order", false], ["C6", "E", "gt", "P3", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["P1"], label: "UP TREND" }], labels: ["1", "2", "3", "UP TREND", "stop loss order"], place: { P1: "1", P2: "2", P3: "3" }, detect: ["C1", "C2"], entry: ["After breakout, add stop loss"], unresolved: ["Stop price not given", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P39-D1", name: "Valid pullback downtrend", variant: "candle", page: 39, dir: "bearish", binder: "pivots", points: [["a", 100], ["P1", 25], ["P2", 65], ["P3", 25], ["E", 0]], rel: [["C1", "E", "lt", "P1", "stated p39", true], ["C2", "P2", "gt", "P1", "drawn", true], ["C3", "P1", "lt", "a", "observed_swing_order", false], ["C4", "P2", "gt", "P1", "observed_swing_order", false], ["C5", "P3", "lt", "P2", "observed_swing_order", false], ["C6", "E", "lt", "P3", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["P1"], label: "DOWN TREND" }], labels: ["1", "2", "3", "DOWN TREND", "stop loss order"], place: { P1: "1", P2: "2", P3: "3" }, detect: ["C1", "C2"], entry: ["After breakout, add stop loss"], unresolved: ["Title reads Liquidity Incentive", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] }
  ],
  catalogue: [
    { id: "ALC-P05-D1..D4", name: "Bullish / bearish candle anatomy and price path", page: 5, reason: "Illustrations with no detection conditions; nothing to recognise on a chart." },
    { id: "ALC-P06-D1..D4", name: "OHLC candle and path", page: 6, reason: "Illustrations with no detection conditions." },
    { id: "ALC-P07-D1, ALC-P07-D2", name: "Charts with rejection zones", page: 7, reason: "Examples only; grey zones have no stated rule." },
    { id: "ALC-P08-D1", name: "Anatomy of price rejection path", page: 8, reason: "Only R > s is drawn; too generic to recognise as a structure." },
    { id: "ALC-P08-D3, ALC-P08-D5", name: "Pin bar at resistance / support", page: 8, reason: "Wick length ratio is not given, so a pin bar cannot be confirmed." },
    { id: "ALC-P08-D6", name: "Line chart used for higher timeframe entries", page: 8, reason: "Example only." },
    { id: "ALC-P10-D4, ALC-P11-D4", name: "Resistance / Support inset on real chart", page: 10, reason: "Inset mixes a candle pair with a line sketch; caption blurry. Covered by P10-D1/D2 and P11-D1/D2." },
    { id: "ALC-P17-D8, ALC-P17-D9", name: "Open and close (gap) SNR with LTF inset", page: 17, reason: "Hybrid candle-plus-path drawing with a lower-timeframe inset; the retest point T cannot be tied to the HTF candle fields by this extract. Unresolved." },
    { id: "ALC-P17-D10, ALC-P17-D11", name: "Higher timeframe OCL / Lower timeframe SNR", page: 17, reason: "Examples only; no detection conditions." },
    { id: "ALC-P18-D1, ALC-P18-D2, ALC-P19-D2", name: "OCL graphic mode / OB insets", page: 18, reason: "The OCL level o and the OB box are not tied to a candle in the extract; insets have no conditions." },
    { id: "ALC-P20-D1..D4", name: "HTF gap SNR selling / buying with LTF breakout", page: 20, reason: "Gap edges g1/g2 are not tied to candle fields and the LTF breakout needs a second timeframe; zone width unresolved." },
    { id: "ALC-P23-D1, ALC-P23-D2, ALC-P23-D3", name: "H4 engulfing breakout / 2H gap RBS / H4 zone refined to 2H", page: 23, reason: "Multi-timeframe real-chart examples with blurry callouts." },
    { id: "ALC-P24-D3, ALC-P24-D4", name: "Classical SNR on candle / line chart", page: 24, reason: "No detection conditions." },
    { id: "ALC-P26-D1, ALC-P26-D2, ALC-P26-D3", name: "Daily storyline / Reversal at H4 key level with H4 gap SNR", page: 26, reason: "Example only (D1); D2/D3 need a gap zone whose width is not drawn and a lower timeframe." },
    { id: "ALC-P27-D1, ALC-P27-D2", name: "H4 confirmation and roadblock / H1 validation", page: 27, reason: "Examples only; callouts blurry." },
    { id: "ALC-P32-D1..D11", name: "Repeat of the page 17 drawings", page: 32, reason: "Duplicates of ALC-P17-D1..D11 (evaluated under the page 17 ids).", dup: "ALC-P17" },
    { id: "ALC-P33-D1..D6", name: "Repeat of the page 20 drawings", page: 33, reason: "Duplicates of ALC-P20-D1..D6.", dup: "ALC-P20" },
    { id: "ALC-P34-D1, ALC-P35-D1", name: "Engulfing OB after sweep", page: 34, reason: "Point O is a candle open inside a swing path (hybrid), and pages 34, 35 and 125 define the OB zone differently. Unresolved until the zone definition is settled." },
    { id: "PART 7 (pages 47-54)", name: "Bearish trendline keys 2-3, bullish keys 1-3", page: 47, reason: "This part of the extract was never received. Page 52 also notes the bullish keys are not an exact mirror of the bearish keys." },
    { id: "ALC-P13-D4", name: "Bullish QM, candlestick chart", page: 13, reason: "The extract itself marks it runnable_as_detector: false \u2014 the left shoulder and head candles cannot be identified with confidence and the level is anchored to an 'unidentified left-shoulder low'. Only BH > H1 and RT < H1 are drawn." },
    { id: "pages 9 and 16", name: "Records not received", page: 9, reason: "No drawing record for these pages was sent; page 9 is listed in the extract as having no drawing record." }
  ]
};

// src/engine/pdf/patterns-b.json
var patterns_b_default = {
  schema: "alchemist-pdf-patterns/1",
  pages: "40-152",
  patterns: [
    { id: "ALC-P40-D1", name: "IDM used for high/low confirmation", variant: "chart", page: 40, dir: "bullish", binder: "pivots", points: [["I1", 5], ["H1", 35], ["I2", 30], ["H2", 55], ["I3", 50], ["H3", 80], ["I4", 65], ["E", 100]], rel: [["C1", "I2", "gt", "I1", "drawn", true], ["C2", "I3", "gt", "I2", "drawn", true], ["C3", "I4", "gt", "I3", "drawn", true], ["C4", "H1", "gt", "I1", "observed_swing_order", false], ["C5", "I2", "lt", "H1", "observed_swing_order", false], ["C6", "H2", "gt", "I2", "observed_swing_order", false], ["C7", "I3", "lt", "H2", "observed_swing_order", false], ["C8", "H3", "gt", "I3", "observed_swing_order", false], ["C9", "I4", "lt", "H3", "observed_swing_order", false], ["C10", "E", "gt", "I4", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["I1"], label: "IDM" }, { type: "horizontal", anchors: ["I2"], label: "IDM" }, { type: "horizontal", anchors: ["I3"], label: "IDM" }, { type: "horizontal", anchors: ["I4"], label: "IDM" }], labels: ["IDM"], place: { I1: "IDM", I2: "IDM", I3: "IDM", I4: "IDM" }, detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P41-D1", name: "IDM chain uptrend", variant: "chart", page: 41, dir: "bullish", binder: "pivots", points: [["I1", 10], ["H1", 45], ["I2", 30], ["H2", 65], ["I3", 55], ["H3", 80], ["I4", 62], ["E", 100]], rel: [["C1", "I2", "gt", "I1", "drawn", true], ["C2", "I3", "gt", "I2", "drawn", true], ["C3", "H1", "gt", "I1", "observed_swing_order", false], ["C4", "I2", "lt", "H1", "observed_swing_order", false], ["C5", "H2", "gt", "I2", "observed_swing_order", false], ["C6", "I3", "lt", "H2", "observed_swing_order", false], ["C7", "H3", "gt", "I3", "observed_swing_order", false], ["C8", "I4", "lt", "H3", "observed_swing_order", false], ["C9", "E", "gt", "I4", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["I1"], label: "IDM" }, { type: "horizontal", anchors: ["I2"], label: "IDM" }, { type: "horizontal", anchors: ["I3"], label: "IDM" }, { type: "horizontal", anchors: ["I4"], label: "IDM" }], labels: ["IDM", "UP TREND", "curved arrows"], place: { I1: "IDM", I2: "IDM", I3: "IDM", I4: "IDM" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P42-D1", name: "IDM chain downtrend", variant: "chart", page: 42, dir: "bearish", binder: "pivots", points: [["I1", 95], ["L1", 70], ["I2", 58], ["L2", 40], ["I3", 55], ["L3", 15], ["sw", 60], ["E", 70]], types: { I2: "H", sw: "H", E: "H" }, rel: [["C1", "I2", "lt", "I1", "drawn", true], ["C2", "L2", "lt", "L1", "drawn", true], ["C3", "L3", "lt", "L2", "drawn", true], ["C4", "L1", "lt", "I1", "observed_swing_order", false], ["C5", "I2", "lt", "L1", "observed_swing_order", false], ["C6", "L2", "lt", "I2", "observed_swing_order", false], ["C7", "I3", "gt", "L2", "observed_swing_order", false], ["C8", "L3", "lt", "I3", "observed_swing_order", false], ["C9", "sw", "gt", "L3", "observed_swing_order", false], ["C10", "E", "gt", "sw", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["I1"], label: "IDM" }, { type: "horizontal", anchors: ["I2"], label: "IDM" }, { type: "horizontal", anchors: ["I3"], label: "IDM" }], labels: ["IDM", "DOWN TREND"], place: { I1: "IDM", I2: "IDM", I3: "IDM" }, detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P43-D1", name: "BOS with inducement uptrend", variant: "chart", page: 43, dir: "bullish", binder: "pivots", points: [["i1", 10], ["B1", 30], ["i2", 20], ["B2", 55], ["i3", 45], ["B3", 80], ["E", 100]], rel: [["C1", "B2", "gt", "B1", "drawn", true], ["C2", "B3", "gt", "B2", "drawn", true], ["C3", "B1", "gt", "i1", "observed_swing_order", false], ["C4", "i2", "lt", "B1", "observed_swing_order", false], ["C5", "B2", "gt", "i2", "observed_swing_order", false], ["C6", "i3", "lt", "B2", "observed_swing_order", false], ["C7", "B3", "gt", "i3", "observed_swing_order", false], ["C8", "E", "gt", "B3", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["B1"], label: "BOS" }, { type: "horizontal", anchors: ["B2"], label: "BOS" }, { type: "horizontal", anchors: ["B3"], label: "BOS" }], labels: ["BOS", "IDM", "UP TREND"], place: { i1: "IDM", i2: "IDM", i3: "IDM", B1: "BOS", B2: "BOS", B3: "BOS" }, detect: ["C1", "C2"], entry: ["BOS valid only with IDM (page 43)"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P44-D1", name: "BOS with inducement downtrend", variant: "chart", page: 44, dir: "bearish", binder: "pivots", points: [["i1", 90], ["B1", 65], ["i2", 70], ["B2", 40], ["i3", 40], ["B3", 15], ["E", 0]], types: { i3: "H" }, rel: [["C1", "B2", "lt", "B1", "drawn", true], ["C2", "B3", "lt", "B2", "drawn", true], ["C3", "B1", "lt", "i1", "observed_swing_order", false], ["C4", "i2", "gt", "B1", "observed_swing_order", false], ["C5", "B2", "lt", "i2", "observed_swing_order", false], ["C6", "i3", "equal_within_tolerance", "B2", "observed_swing_order", false], ["C7", "B3", "lt", "i3", "observed_swing_order", false], ["C8", "E", "lt", "B3", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["B1"], label: "BOS" }, { type: "horizontal", anchors: ["B2"], label: "BOS" }, { type: "horizontal", anchors: ["B3"], label: "BOS" }], labels: ["BOS", "IDM", "DOWN TREND"], place: { i1: "IDM", i2: "IDM", i3: "IDM", B1: "BOS", B2: "BOS", B3: "BOS" }, detect: ["C1", "C2"], entry: ["BOS valid only with IDM (page 43)"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P46-D1", name: "Bearish trendline key 1", variant: "schematic", page: 46, dir: "bearish", binder: "pivots", points: [["a", 55], ["1", 25], ["h1", 65], ["2", 35], ["h2", 85], ["b", 5], ["3", 52], ["E", 0]], rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "b", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h1", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h1", "observed_swing_order", false], ["C7", "h2", "gt", "2", "observed_swing_order", false], ["C8", "b", "lt", "h2", "observed_swing_order", false], ["C9", "3", "gt", "b", "observed_swing_order", false], ["C10", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "BEARISH TL - Downward Trend" }], labels: ["1", "2", "3", "ENTRY 3", "BEARISH TL - Downward Trend"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3, retest from below"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P46-D2", name: "Bearish trendline key 1", variant: "line", page: 46, dir: "bearish", binder: "pivots", tf: "M15", points: [["a", 45], ["1", 30], ["2", 36], ["p", 50], ["q", 15], ["3", 90], ["E", 0]], types: { "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "2", "gt", "1", "observed_swing_order", false], ["C5", "p", "gt", "2", "observed_swing_order", false], ["C6", "q", "lt", "p", "observed_swing_order", false], ["C7", "3", "gt", "q", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2"], entry: ["Sell at 3"], unresolved: ["Peak stops just short of the line", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P46-D3", name: "Bearish trendline key 1", variant: "candle", page: 46, dir: "bearish", binder: "pivots", tf: "M15", points: [["a", 25], ["1", 25], ["2", 32], ["p", 50], ["q", 10], ["3", 95], ["E", 0]], types: { a: "L", "1": "L", "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "equal_within_tolerance", "a", "observed_swing_order", false], ["C4", "2", "gt", "1", "observed_swing_order", false], ["C5", "p", "gt", "2", "observed_swing_order", false], ["C6", "q", "lt", "p", "observed_swing_order", false], ["C7", "3", "gt", "q", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P55-D1", name: "Bullish trendline key 4", variant: "schematic", page: 55, dir: "bullish", binder: "pivots", points: [["a", 5], ["1", 55], ["b", 15], ["2", 50], ["c", 5], ["H", 80], ["d", 35], ["3", 33], ["E", 100]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "H", "gt", "1", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "b", "lt", "1", "observed_swing_order", false], ["C6", "2", "gt", "b", "observed_swing_order", false], ["C7", "c", "lt", "2", "observed_swing_order", false], ["C8", "H", "gt", "c", "observed_swing_order", false], ["C9", "d", "lt", "H", "observed_swing_order", false], ["C10", "3", "lt", "d", "observed_swing_order", false], ["C11", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Buy at 3, retest from above"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P55-D2", name: "Bullish trendline key 4", variant: "line", page: 55, dir: "bullish", binder: "pivots", tf: "M15", points: [["a", 40], ["1", 50], ["2", 48], ["H", 85], ["3", 40], ["E", 100]], types: { "2": "H" }, rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "H", "gt", "1", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "2", "lt", "1", "observed_swing_order", false], ["C6", "H", "gt", "2", "observed_swing_order", false], ["C7", "3", "lt", "H", "observed_swing_order", false], ["C8", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P55-D3", name: "Bullish trendline key 4", variant: "candle", page: 55, dir: "bullish", binder: "pivots", tf: "M15", points: [["a", 10], ["1", 40], ["2", 38], ["H", 80], ["3", 30], ["E", 100]], types: { "2": "H" }, rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "H", "gt", "1", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "2", "lt", "1", "observed_swing_order", false], ["C6", "H", "gt", "2", "observed_swing_order", false], ["C7", "3", "lt", "H", "observed_swing_order", false], ["C8", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P56-D1", name: "Bullish trendline key 5", variant: "schematic", page: 56, dir: "bullish", binder: "pivots", points: [["a", 75], ["1", 40], ["h", 75], ["2", 28], ["h2", 75], ["3", 10], ["E", 100]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "3", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "h2", "gt", "2", "observed_swing_order", false], ["C8", "3", "lt", "h2", "observed_swing_order", false], ["C9", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P56-D2", name: "Bullish trendline key 5", variant: "line", page: 56, dir: "bullish", binder: "pivots", tf: "M15", points: [["a", 5], ["1", 25], ["2", 23], ["H", 60], ["3", 18], ["E", 100]], types: { "1": "L", "2": "L", "3": "L" }, rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "gt", "a", "observed_swing_order", false], ["C4", "2", "lt", "1", "observed_swing_order", false], ["C5", "H", "gt", "2", "observed_swing_order", false], ["C6", "3", "lt", "H", "observed_swing_order", false], ["C7", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P56-D3", name: "Bullish trendline key 5", variant: "candle", page: 56, dir: "bullish", binder: "pivots", tf: "M15", points: [["a", 5], ["1", 22], ["2", 20], ["H", 55], ["3", 15], ["E", 100]], types: { "1": "L", "2": "L", "3": "L" }, rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "gt", "a", "observed_swing_order", false], ["C4", "2", "lt", "1", "observed_swing_order", false], ["C5", "H", "gt", "2", "observed_swing_order", false], ["C6", "3", "lt", "H", "observed_swing_order", false], ["C7", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P57-D1", name: "Bullish trendline key 6", variant: "schematic", page: 57, dir: "bullish", binder: "pivots", points: [["a", 50], ["1", 10], ["h", 60], ["2", 18], ["h2", 75], ["3", 28], ["E", 100]], rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "gt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "h2", "gt", "2", "observed_swing_order", false], ["C8", "3", "lt", "h2", "observed_swing_order", false], ["C9", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P57-D2", name: "Bullish trendline key 6", variant: "line", page: 57, dir: "bullish", binder: "pivots", tf: "M15", points: [["a", 45], ["1", 10], ["2", 13], ["H", 80], ["3", 30], ["E", 100]], types: { "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "2", "gt", "1", "observed_swing_order", false], ["C5", "H", "gt", "2", "observed_swing_order", false], ["C6", "3", "lt", "H", "observed_swing_order", false], ["C7", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P57-D3", name: "Bullish trendline key 6", variant: "candle", page: 57, dir: "bullish", binder: "pivots", tf: "M15", points: [["a", 55], ["1", 5], ["2", 9], ["H", 70], ["3", 25], ["E", 100]], types: { "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "2", "gt", "1", "observed_swing_order", false], ["C5", "H", "gt", "2", "observed_swing_order", false], ["C6", "3", "lt", "H", "observed_swing_order", false], ["C7", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2"], entry: ["Buy at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P58-D1", name: "Downtrend entry, open/close level", variant: "real_candle", page: 58, dir: "bearish", binder: "pivots", cm: true, points: [["a", 20], ["R", 75], ["b", 25], ["T", 75], ["E", 10]], rel: [["C1", "T", "equal_within_tolerance", "R", "drawn", true], ["C2", "R", "gt", "a", "observed_swing_order", false], ["C3", "b", "lt", "R", "observed_swing_order", false], ["C4", "T", "gt", "b", "observed_swing_order", false], ["C5", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "daily open/close line" }], labels: ["ENTRY ILLUSTRATION FOR DOWNTREND", "daily open/close line callout"], detect: ["C1"], entry: ["Sell at level"], unresolved: ["Callout text blurry", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P58-D2", name: "Downtrend entry, open/close level", variant: "real_line", page: 58, dir: "bearish", binder: "pivots", cm: true, points: [["a", 80], ["R", 80], ["b", 10], ["T", 75], ["E", 30]], types: { a: "H", R: "H" }, rel: [["C1", "T", "equal_within_tolerance", "R", "drawn", true], ["C2", "R", "equal_within_tolerance", "a", "observed_swing_order", false], ["C3", "b", "lt", "R", "observed_swing_order", false], ["C4", "T", "gt", "b", "observed_swing_order", false], ["C5", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "rejection callout" }], labels: ["rejection callout"], detect: ["C1"], entry: ["Sell at level"], unresolved: ["Callout text blurry", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P66-D1", name: "CRT candle structure, buy side", variant: "candle", page: 66, dir: "bullish", binder: "candles", tf: "4H then 30M", cm: true, points: [["H1", 65], ["L1", 35], ["sw", 10], ["c", 60], ["E", 95]], fields: { H1: [0, "h"], L1: [0, "l"], sw: [1, "l"], c: [1, "c"], E: [2, "c"] }, rel: [["C1", "sw", "lt", "L1", "drawn", true], ["C2", "c", "gt", "L1", "drawn", true], ["C3", "L1", "lt", "H1", "observed_swing_order", false], ["C4", "sw", "lt", "L1", "observed_swing_order", false], ["C5", "c", "gt", "sw", "observed_swing_order", false], ["C6", "E", "gt", "c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["H1"], label: "CRT H" }, { type: "horizontal", anchors: ["L1"], label: "CRT L" }], labels: ["CRT H", "CRT L", "Key Level"], place: { sw: "Key Level" }, detect: ["C1", "C2"], unresolved: ["Small labels blurry", "4H range then 30M entry is drawn; evaluated on consecutive candles of the viewed timeframe", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P66-D2", name: "CRT candle structure, sell side", variant: "candle", page: 66, dir: "bearish", binder: "candles", tf: "4H then 30M", cm: true, points: [["L1", 35], ["H1", 70], ["sw", 90], ["c", 40], ["E", 5]], fields: { L1: [0, "l"], H1: [0, "h"], sw: [1, "h"], c: [1, "c"], E: [2, "c"] }, rel: [["C1", "sw", "gt", "H1", "drawn", true], ["C2", "c", "lt", "H1", "drawn", true], ["C3", "H1", "gt", "L1", "observed_swing_order", false], ["C4", "sw", "gt", "H1", "observed_swing_order", false], ["C5", "c", "lt", "sw", "observed_swing_order", false], ["C6", "E", "lt", "c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["H1"], label: "CRT H" }, { type: "horizontal", anchors: ["L1"], label: "CRT L" }], labels: ["Key Level", "CRT"], place: { sw: "Key Level" }, detect: ["C1", "C2"], unresolved: ["Small labels blurry", "4H range then 30M entry is drawn; evaluated on consecutive candles of the viewed timeframe", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P76-D1", name: "4H and 15M entry correlation", variant: "real_candle", page: 76, dir: "bullish", binder: "pivots", tf: "4H and 15M", cm: true, points: [["h", 90], ["S", 30], ["ts", 20], ["B", 55], ["T", 33], ["E", 100]], rel: [["C1", "ts", "lt", "S", "drawn", true], ["C2", "B", "gt", "S", "drawn", true], ["C3", "E", "gt", "B", "drawn", true], ["C4", "S", "lt", "h", "observed_swing_order", false], ["C5", "ts", "lt", "S", "observed_swing_order", false], ["C6", "B", "gt", "ts", "observed_swing_order", false], ["C7", "T", "lt", "B", "observed_swing_order", false], ["C8", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "entry line" }], zones: [{ type: "zone", anchors: ["S"] }], labels: ["identify a (miss = touch) very close to last 15m candle", "entry line", "turtle soup(ts)", "wait for market tapping into a key level (4h)"], place: { ts: "turtle soup(ts)" }, detect: ["C1", "C2", "C3"], entry: ["Buy at entry line"], unresolved: ["Callout text blurry", "Drawn across 4H and 15M; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P86-D1", name: "Single-move buy confirmation", variant: "real_candle", page: 86, dir: "bullish", binder: "pivots", tf: "4H and 15M", cm: true, points: [["h", 80], ["S", 30], ["ts", 20], ["B", 55], ["T", 32], ["E", 100]], rel: [["C1", "ts", "lt", "S", "drawn", true], ["C2", "E", "gt", "B", "drawn", true], ["C3", "S", "lt", "h", "observed_swing_order", false], ["C4", "ts", "lt", "S", "observed_swing_order", false], ["C5", "B", "gt", "ts", "observed_swing_order", false], ["C6", "T", "lt", "B", "observed_swing_order", false], ["C7", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "4H key level" }, { type: "horizontal", anchors: ["T"], label: "entry" }], labels: ["turtle soup (ts) must be present", "4H key level", "note 15min candle after price touch", "make sure a break is confirmed on line chart"], place: { ts: "turtle soup (ts) must be present" }, detect: ["C1", "C2"], entry: ["Buy on break of entry line"], unresolved: ["Drawn across 4H and 15M; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P87-D1", name: "Single-move sell confirmation", variant: "real_candle", page: 87, dir: "bearish", binder: "pivots", tf: "4H and 15M", cm: true, points: [["a", 10], ["K", 95], ["x", 70], ["T", 85], ["E", 10]], rel: [["C1", "T", "lt", "K", "drawn", true], ["C2", "E", "lt", "x", "drawn", true], ["C3", "K", "gt", "a", "observed_swing_order", false], ["C4", "x", "lt", "K", "observed_swing_order", false], ["C5", "T", "gt", "x", "observed_swing_order", false], ["C6", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["K"], label: "4H key level" }, { type: "horizontal", anchors: ["T"], label: "last bearish 15min entry candle" }], labels: ["4H key level", "last bearish 15min entry candle", "confirm break on line chart"], detect: ["C1", "C2"], entry: ["Sell on break"], unresolved: ["Page titled Sell confirmation", "Drawn across 4H and 15M; evaluated on the viewed timeframe only", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced"] },
    { id: "ALC-P107-D1", name: "MSNR x Trendline title chart", variant: "line", page: 107, dir: "bearish", binder: "pivots", points: [["a", 10], ["1", 35], ["2", 55], ["3", 90], ["E", 35]], types: { "1": "H", "2": "H", "3": "H" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "gt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "2", "gt", "1", "observed_swing_order", false], ["C6", "3", "gt", "2", "observed_swing_order", false], ["C7", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "MSNR X TRENDLINE" }], labels: ["1", "2", "3", "MSNR X TRENDLINE", "ZBTC"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["At 3"], unresolved: ["Title art", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P109-D1", name: "Support V, line and level", variant: "line", page: 109, dir: "bullish", binder: "pivots", cm: true, points: [["a", 85], ["V", 15], ["E", 95]], rel: [["C1", "V", "lt", "a", "drawn", true], ["C2", "E", "gt", "V", "drawn", true], ["C3", "V", "lt", "a", "observed_swing_order", false], ["C4", "E", "gt", "V", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "Support" }], labels: ["Support", "Basic MSNR", "Indonesian note: not every support is a buy area"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P109-D2", name: "Support, candle version", variant: "candle", page: 109, dir: "bullish", binder: "candles", cm: true, points: [["C1c", 20], ["C2o", 20], ["C2c", 45], ["C3c", 95]], fields: { C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"], C3c: [2, "c"] }, rel: [["C1", "C2c", "gt", "C2o", "drawn", true], ["C2", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C3", "C2c", "gt", "C2o", "observed_swing_order", false], ["C4", "C3c", "gt", "C2c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "Support" }], labels: ["Support"], place: { C1c: "Support" }, detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P109-D3", name: "SBR candle chart", variant: "candle", page: 109, dir: "bearish", binder: "pivots", cm: true, points: [["a", 60], ["h", 100], ["S", 55], ["T", 55], ["E", 0]], types: { T: "H" }, rel: [["C1", "T", "equal_within_tolerance", "S", "drawn", true], ["C2", "E", "lt", "S", "drawn", true], ["C3", "h", "gt", "a", "observed_swing_order", false], ["C4", "S", "lt", "h", "observed_swing_order", false], ["C5", "T", "equal_within_tolerance", "S", "observed_swing_order", false], ["C6", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], labels: ["SBR", "Support Become Resistance"], place: { T: "SBR" }, detect: ["C1", "C2"], entry: ["At grey dot retest"], unresolved: ["Caption calls this Resistance", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P110-D1", name: "Classic A candle chart", variant: "chart", page: 110, dir: "bearish", binder: "pivots", cm: true, points: [["a", 50], ["A", 90], ["b", 40], ["r", 80], ["E", 5]], rel: [["C1", "r", "lt", "A", "drawn", true], ["C2", "b", "lt", "A", "drawn", true], ["C3", "A", "gt", "a", "observed_swing_order", false], ["C4", "b", "lt", "A", "observed_swing_order", false], ["C5", "r", "gt", "b", "observed_swing_order", false], ["C6", "E", "lt", "r", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["A"], label: "CLASSIC A" }], labels: ["CLASSIC A"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P110-D2", name: "Classic A schematic", variant: "line", page: 110, dir: "bearish", binder: "pivots", cm: true, points: [["a", 10], ["A", 90], ["E", 10]], rel: [["C1", "A", "gt", "a", "drawn", true], ["C2", "A", "gt", "E", "drawn", true], ["C3", "A", "gt", "a", "observed_swing_order", false], ["C4", "E", "lt", "A", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["A"], label: "(Classic A)" }], labels: ["(Classic A)"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P112-D1", name: "Classic V schematic", variant: "line", page: 112, dir: "bullish", binder: "pivots", points: [["a", 90], ["V", 10], ["E", 90]], rel: [["C1", "V", "lt", "a", "drawn", true], ["C2", "V", "lt", "E", "drawn", true], ["C3", "V", "lt", "a", "observed_swing_order", false], ["C4", "E", "gt", "V", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "(CLASSIC V)" }], labels: ["(CLASSIC V)"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P112-D2", name: "Classic V candle chart", variant: "chart", page: 112, dir: "bullish", binder: "pivots", points: [["a", 100], ["V", 10], ["r", 20], ["w", 10], ["E", 90]], rel: [["C1", "w", "equal_within_tolerance", "V", "drawn", true], ["C2", "E", "gt", "r", "drawn", true], ["C3", "V", "lt", "a", "observed_swing_order", false], ["C4", "r", "gt", "V", "observed_swing_order", false], ["C5", "w", "lt", "r", "observed_swing_order", false], ["C6", "E", "gt", "w", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["V"], label: "CLASSIC V" }], labels: ["CLASSIC V"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P114-D1", name: "RBS minimal schematic", variant: "line", page: 114, dir: "bullish", binder: "pivots", cm: true, points: [["a", 5], ["R", 45], ["L", 20], ["H", 75], ["T", 45], ["E", 100]], rel: [["C1", "H", "gt", "R", "drawn", true], ["C2", "T", "equal_within_tolerance", "R", "drawn", true], ["C3", "L", "lt", "R", "drawn", true], ["C4", "R", "gt", "a", "observed_swing_order", false], ["C5", "L", "lt", "R", "observed_swing_order", false], ["C6", "H", "gt", "L", "observed_swing_order", false], ["C7", "T", "lt", "H", "observed_swing_order", false], ["C8", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS" }], labels: ["RBS", "(RESISTANCE BREAK SUPPORT)"], place: { T: "RBS" }, detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P115-D1", name: "RBS arrow schematic", variant: "line", page: 115, dir: "bullish", binder: "pivots", cm: true, points: [["a", 10], ["R", 55], ["L", 30], ["H", 90], ["T", 55], ["E", 80]], rel: [["C1", "H", "gt", "R", "drawn", true], ["C2", "T", "equal_within_tolerance", "R", "drawn", true], ["C3", "L", "lt", "R", "drawn", true], ["C4", "R", "gt", "a", "observed_swing_order", false], ["C5", "L", "lt", "R", "observed_swing_order", false], ["C6", "H", "gt", "L", "observed_swing_order", false], ["C7", "T", "lt", "H", "observed_swing_order", false], ["C8", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS [Resistance Become Support]" }], labels: ["RBS [Resistance Become Support]", "Indonesian note"], place: { T: "RBS" }, detect: ["C1", "C2", "C3"], entry: ["Arrow at retest"], unresolved: ["Page also has Quasimodo cover art, not a diagram", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P117-D1", name: "SBR minimal schematic", variant: "line", page: 117, dir: "bearish", binder: "pivots", points: [["a", 100], ["S", 55], ["H", 90], ["L", 20], ["T", 55], ["E", 5]], rel: [["C1", "L", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "drawn", true], ["C3", "H", "gt", "S", "drawn", true], ["C4", "S", "lt", "a", "observed_swing_order", false], ["C5", "H", "gt", "S", "observed_swing_order", false], ["C6", "L", "lt", "H", "observed_swing_order", false], ["C7", "T", "gt", "L", "observed_swing_order", false], ["C8", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR" }], labels: ["SBR", "(SUPPORT BREAKS RESISTANCE)"], place: { T: "SBR" }, detect: ["C1", "C2", "C3"], unresolved: ["Sub-label wording is inverted", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P117-D2", name: "SBR candle chart", variant: "chart", page: 117, dir: "bearish", binder: "pivots", points: [["a", 40], ["H", 100], ["m", 60], ["T", 85], ["E", 5]], rel: [["C1", "T", "lt", "H", "drawn", true], ["C2", "H", "gt", "a", "observed_swing_order", false], ["C3", "m", "lt", "H", "observed_swing_order", false], ["C4", "T", "gt", "m", "observed_swing_order", false], ["C5", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["H"], label: "SBR" }], labels: ["SBR"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P118-D1", name: "OCL bullish run", variant: "candle", page: 118, dir: "bullish", binder: "candles", points: [["C1o", 10], ["C1c", 40], ["C2o", 40], ["C2c", 65], ["C3c", 95]], fields: { C1o: [0, "o"], C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"], C3c: [2, "c"] }, rel: [["C1", "C1c", "equal_within_tolerance", "C2o", "stated p118", true], ["C2", "C2c", "gt", "C1c", "stated p118", true], ["C3", "C1c", "gt", "C1o", "observed_swing_order", false], ["C4", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C5", "C2c", "gt", "C2o", "observed_swing_order", false], ["C6", "C3c", "gt", "C2c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "OCL [Open Close Candle]" }], labels: ["OCL [Open Close Candle]", "Bullish"], place: { C1c: "OCL" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P118-D2", name: "OCL bearish run", variant: "candle", page: 118, dir: "bearish", binder: "candles", points: [["C1o", 90], ["C1c", 60], ["C2o", 60], ["C2c", 35], ["C3c", 5]], fields: { C1o: [0, "o"], C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"], C3c: [2, "c"] }, rel: [["C1", "C1c", "equal_within_tolerance", "C2o", "stated p118", true], ["C2", "C2c", "lt", "C1c", "stated p118", true], ["C3", "C1c", "lt", "C1o", "observed_swing_order", false], ["C4", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C5", "C2c", "lt", "C2o", "observed_swing_order", false], ["C6", "C3c", "lt", "C2c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "OCL [Open Close Candle]" }], labels: ["OCL [Open Close Candle]", "Bearish"], place: { C1c: "OCL" }, detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P119-D1", name: "QM minimal schematic", variant: "line", page: 119, dir: "bearish", binder: "pivots", points: [["a", 10], ["LS", 65], ["p", 40], ["HD", 100], ["q", 30], ["RS", 65], ["E", 5]], rel: [["C1", "HD", "gt", "LS", "drawn", true], ["C2", "q", "lt", "p", "drawn", true], ["C3", "RS", "equal_within_tolerance", "LS", "drawn", true], ["C4", "LS", "gt", "a", "observed_swing_order", false], ["C5", "p", "lt", "LS", "observed_swing_order", false], ["C6", "HD", "gt", "p", "observed_swing_order", false], ["C7", "q", "lt", "HD", "observed_swing_order", false], ["C8", "RS", "gt", "q", "observed_swing_order", false], ["C9", "E", "lt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QM" }], labels: ["QM", "QM(QUASIMODO)"], detect: ["C1", "C2", "C3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P120-D1", name: "Bearish trendline key 4", variant: "schematic", page: 120, dir: "bearish", binder: "pivots", dup: "ALC-P49-D1", cm: true, points: [["a", 80], ["1", 55], ["h", 75], ["2", 52], ["H", 100], ["b", 10], ["3", 45], ["E", 0]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "b", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "H", "gt", "2", "observed_swing_order", false], ["C8", "b", "lt", "H", "observed_swing_order", false], ["C9", "3", "gt", "b", "observed_swing_order", false], ["C10", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3, retest from below"], unresolved: ["Original on page 49 (part 7) was not received; evaluated from the page 120 repeat", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P120-D2", name: "Bearish trendline key 4", variant: "line", page: 120, dir: "bearish", binder: "pivots", tf: "M15", dup: "ALC-P49-D2", cm: true, points: [["a", 100], ["1", 80], ["2", 78], ["b", 25], ["3", 55], ["E", 0]], types: { "1": "L", "2": "L" }, rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "b", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "2", "lt", "1", "observed_swing_order", false], ["C6", "b", "lt", "2", "observed_swing_order", false], ["C7", "3", "gt", "b", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["Original on page 49 (part 7) was not received", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P120-D3", name: "Bearish trendline key 4", variant: "candle", page: 120, dir: "bearish", binder: "pivots", tf: "M15", dup: "ALC-P49-D3", cm: true, points: [["a", 100], ["1", 80], ["2", 76], ["b", 25], ["3", 52], ["E", 0]], types: { "1": "L", "2": "L" }, rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "b", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "2", "lt", "1", "observed_swing_order", false], ["C6", "b", "lt", "2", "observed_swing_order", false], ["C7", "3", "gt", "b", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ENTRY 3", "M15"], place: { "1": "1", "2": "2", "3": "ENTRY 3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["Original on page 49 (part 7) was not received", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given"] },
    { id: "ALC-P121-D1", name: "Qm neckline retest, candles", variant: "candle", page: 121, dir: "bearish", binder: "pivots", points: [["LS", 85], ["h", 95], ["b", 30], ["T", 85], ["E", 0]], types: { LS: "H", h: "H" }, rel: [["C1", "T", "equal_within_tolerance", "LS", "drawn", true], ["C2", "b", "lt", "LS", "drawn", true], ["C3", "h", "gt", "LS", "observed_swing_order", false], ["C4", "b", "lt", "h", "observed_swing_order", false], ["C5", "T", "gt", "b", "observed_swing_order", false], ["C6", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "Qm [Quasimodo]" }], labels: ["Qm [Quasimodo]", "grey dot"], place: { T: "grey dot" }, detect: ["C1", "C2"], entry: ["Retest at grey dot"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P121-D2", name: "Qm neckline retest, line", variant: "line", page: 121, dir: "bearish", binder: "pivots", points: [["a", 70], ["LS", 85], ["h", 95], ["b", 20], ["p", 55], ["E", 0]], types: { LS: "H", h: "H" }, rel: [["C1", "h", "gt", "LS", "drawn", true], ["C2", "b", "lt", "a", "drawn", true], ["C3", "LS", "gt", "a", "observed_swing_order", false], ["C4", "h", "gt", "LS", "observed_swing_order", false], ["C5", "b", "lt", "h", "observed_swing_order", false], ["C6", "p", "gt", "b", "observed_swing_order", false], ["C7", "E", "lt", "p", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "Qm [Quasimodo]" }], labels: ["Qm [Quasimodo]", "grey dot"], place: { p: "grey dot" }, detect: ["C1", "C2"], entry: ["Retest at grey dot"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P122-D1", name: "Three-touch trendline, candles", variant: "candle", page: 122, dir: "bullish", binder: "pivots", cm: true, points: [["a", 90], ["1", 55], ["h", 85], ["2", 40], ["h2", 95], ["3", 15], ["E", 90]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "3", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "h2", "gt", "2", "observed_swing_order", false], ["C8", "3", "lt", "h2", "observed_swing_order", false], ["C9", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3", "ZBTC"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["At 3"], unresolved: ["Caption calls this Quasimodo", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P122-D2", name: "Three-touch trendline, line", variant: "line", page: 122, dir: "bullish", binder: "pivots", cm: true, points: [["a", 90], ["1", 55], ["h", 85], ["2", 40], ["h2", 95], ["3", 12], ["E", 85]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "3", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "h2", "gt", "2", "observed_swing_order", false], ["C8", "3", "lt", "h2", "observed_swing_order", false], ["C9", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["At 3"], unresolved: ["Caption calls this Quasimodo", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P123-D1", name: "QM plus engineered liquidity", variant: "line", page: 123, dir: "bullish", binder: "pivots", points: [["a", 60], ["s1", 30], ["m", 55], ["HD", 15], ["H", 95], ["X", 40], ["QM", 30], ["E", 100]], rel: [["C1", "HD", "lt", "QM", "drawn", true], ["C2", "H", "gt", "m", "drawn", true], ["C3", "QM", "lt", "X", "drawn", true], ["C4", "s1", "lt", "a", "observed_swing_order", false], ["C5", "m", "gt", "s1", "observed_swing_order", false], ["C6", "HD", "lt", "m", "observed_swing_order", false], ["C7", "H", "gt", "HD", "observed_swing_order", false], ["C8", "X", "lt", "H", "observed_swing_order", false], ["C9", "QM", "lt", "X", "observed_swing_order", false], ["C10", "E", "gt", "QM", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["QM"], label: "QM" }, { type: "horizontal", anchors: ["X"], label: "X" }, { type: "horizontal", anchors: ["m"], label: "MSS" }], labels: ["MSS", "X", "QM", "Qm + Engineered liquidity"], place: { X: "X", QM: "QM" }, detect: ["C1", "C2", "C3"], entry: ["At QM after X is swept"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P123-D2", name: "QM plus structural liquidity", variant: "line", page: 123, dir: "bullish", binder: "pivots", points: [["a", 60], ["s1", 30], ["m", 60], ["HD", 10], ["b", 72], ["p", 40], ["H", 90], ["QM", 30], ["E", 100]], rel: [["C1", "HD", "lt", "QM", "drawn", true], ["C2", "b", "gt", "m", "drawn", true], ["C3", "H", "gt", "b", "drawn", true], ["C4", "QM", "lt", "p", "drawn", true], ["C5", "s1", "lt", "a", "observed_swing_order", false], ["C6", "m", "gt", "s1", "observed_swing_order", false], ["C7", "HD", "lt", "m", "observed_swing_order", false], ["C8", "b", "gt", "HD", "observed_swing_order", false], ["C9", "p", "lt", "b", "observed_swing_order", false], ["C10", "H", "gt", "p", "observed_swing_order", false], ["C11", "QM", "lt", "H", "observed_swing_order", false], ["C12", "E", "gt", "QM", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["QM"], label: "QM" }, { type: "horizontal", anchors: ["m"], label: "MSS" }, { type: "horizontal", anchors: ["b"], label: "BOS" }], labels: ["MSS", "BOS", "X", "QM", "Qm + Structural liquidity"], place: { QM: "QM" }, detect: ["C1", "C2", "C3", "C4"], entry: ["At QM after X is swept"], unresolved: ["The drawing lists a horizontal at X but X is not one of its points; that level is not drawn", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P124-D1", name: "QM plus inducement", variant: "line", page: 124, dir: "bullish", binder: "pivots", points: [["a", 65], ["s1", 30], ["m", 60], ["HD", 10], ["n", 55], ["X", 40], ["H", 80], ["QM", 30], ["E", 100]], rel: [["C1", "HD", "lt", "QM", "drawn", true], ["C2", "H", "gt", "m", "drawn", true], ["C3", "QM", "lt", "X", "drawn", true], ["C4", "s1", "lt", "a", "observed_swing_order", false], ["C5", "m", "gt", "s1", "observed_swing_order", false], ["C6", "HD", "lt", "m", "observed_swing_order", false], ["C7", "n", "gt", "HD", "observed_swing_order", false], ["C8", "X", "lt", "n", "observed_swing_order", false], ["C9", "H", "gt", "X", "observed_swing_order", false], ["C10", "QM", "lt", "H", "observed_swing_order", false], ["C11", "E", "gt", "QM", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["QM"], label: "QM" }, { type: "horizontal", anchors: ["X"], label: "X" }, { type: "horizontal", anchors: ["m"], label: "MSS" }], labels: ["MSS", "X", "QM", "Qm + Inducement"], place: { X: "X", QM: "QM" }, detect: ["C1", "C2", "C3"], entry: ["At QM after X is swept"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P125-D1", name: "FVG and key level without inducement", variant: "line", page: 125, dir: "bullish", binder: "pivots", cm: true, points: [["a", 35], ["s", 5], ["K", 20], ["p", 55], ["q", 40], ["H", 100], ["r", 60], ["T", 20], ["E", 80]], types: { K: "L" }, rel: [["C1", "T", "equal_within_tolerance", "K", "drawn", true], ["C2", "H", "gt", "p", "drawn", true], ["C3", "s", "lt", "a", "observed_swing_order", false], ["C4", "K", "gt", "s", "observed_swing_order", false], ["C5", "p", "gt", "K", "observed_swing_order", false], ["C6", "q", "lt", "p", "observed_swing_order", false], ["C7", "H", "gt", "q", "observed_swing_order", false], ["C8", "r", "lt", "H", "observed_swing_order", false], ["C9", "T", "lt", "r", "observed_swing_order", false], ["C10", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["K"], label: "KEY LEVEL" }], labels: ["FVG", "KEY LEVEL", "(Without Inducement)", "level ticks"], detect: ["C1", "C2"], entry: ["At key level"], unresolved: ["The FVG zone has no anchor points in the extract, so it is not drawn", "Caption describes an engulfing OB", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P127-D1", name: "QM basic", variant: "line", page: 127, dir: "bearish", binder: "pivots", cm: true, points: [["a", 5], ["LS", 80], ["p", 65], ["HD", 95], ["q", 0], ["RS", 80], ["E", 50]], rel: [["C1", "HD", "gt", "LS", "drawn", true], ["C2", "q", "lt", "p", "drawn", true], ["C3", "RS", "equal_within_tolerance", "LS", "drawn", true], ["C4", "E", "lt", "RS", "drawn", true], ["C5", "LS", "gt", "a", "observed_swing_order", false], ["C6", "p", "lt", "LS", "observed_swing_order", false], ["C7", "HD", "gt", "p", "observed_swing_order", false], ["C8", "q", "lt", "HD", "observed_swing_order", false], ["C9", "RS", "gt", "q", "observed_swing_order", false], ["C10", "E", "lt", "RS", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["LS"], label: "QM [Quasimodo]" }], labels: ["QM [Quasimodo]", "Indonesian note: left wing of the market"], detect: ["C1", "C2", "C3", "C4"], entry: ["At RS"], unresolved: ["Caption describes liquidity types", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P129-D1", name: "FVG and key level, sell", variant: "line", page: 129, dir: "bearish", binder: "pivots", points: [["a", 50], ["H", 100], ["L1", 30], ["m", 45], ["L2", 0], ["p", 55], ["q", 45], ["T", 75], ["E", 20]], rel: [["C1", "L2", "lt", "L1", "drawn", true], ["C2", "T", "lt", "H", "drawn", true], ["C3", "H", "gt", "a", "observed_swing_order", false], ["C4", "L1", "lt", "H", "observed_swing_order", false], ["C5", "m", "gt", "L1", "observed_swing_order", false], ["C6", "L2", "lt", "m", "observed_swing_order", false], ["C7", "p", "gt", "L2", "observed_swing_order", false], ["C8", "q", "lt", "p", "observed_swing_order", false], ["C9", "T", "gt", "q", "observed_swing_order", false], ["C10", "E", "lt", "T", "observed_swing_order", false]], lines: [], labels: ["FVG", "KEY LEVEL", "(Without Inducement)"], detect: ["C1", "C2"], entry: ["At key level"], unresolved: ["The key level K and the FVG zone have no anchor points in the extract, so neither is drawn", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P130-D1", name: "BOS with circled sweep points", variant: "real_candle", page: 130, dir: "neutral", binder: "pivots", cm: true, points: [["h", 100], ["L", 35], ["b", 60], ["sw", 5], ["top", 80], ["E", 40]], rel: [["C1", "sw", "lt", "L", "drawn", true], ["C2", "top", "gt", "b", "drawn", true], ["C3", "L", "lt", "h", "observed_swing_order", false], ["C4", "b", "gt", "L", "observed_swing_order", false], ["C5", "sw", "lt", "b", "observed_swing_order", false], ["C6", "top", "gt", "sw", "observed_swing_order", false], ["C7", "E", "lt", "top", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["b"], label: "BOS" }], labels: ["BOS", "(Indukmentlarsiz)", "(Fibo ni yuqoridan pastga torting)"], place: { sw: "sweep" }, detect: ["C1", "C2"], unresolved: ["Uzbek: without inducement, drag fib top to bottom (fib not drawn)", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P133-D1", name: "BOS chart with fib ticks", variant: "real_candle", page: 133, dir: "neutral", binder: "pivots", cm: true, points: [["h", 100], ["L", 35], ["b", 60], ["sw", 5], ["top", 80], ["E", 35]], rel: [["C1", "sw", "lt", "L", "drawn", true], ["C2", "top", "gt", "b", "drawn", true], ["C3", "L", "lt", "h", "observed_swing_order", false], ["C4", "b", "gt", "L", "observed_swing_order", false], ["C5", "sw", "lt", "b", "observed_swing_order", false], ["C6", "top", "gt", "sw", "observed_swing_order", false], ["C7", "E", "lt", "top", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["b"], label: "BOS" }, { type: "fibonacci", anchors: ["top", "sw"] }], labels: ["BOS", "drag fib from top to bottom"], detect: ["C1", "C2"], unresolved: ["Caption calls this a 1-2-3 pair", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P133-D2", name: "Three-touch rising highs, candles", variant: "candle", page: 133, dir: "bearish", binder: "pivots", cm: true, points: [["a", 5], ["1", 55], ["2", 70], ["3", 100], ["E", 30]], types: { "1": "H", "2": "H", "3": "H" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "gt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "2", "gt", "1", "observed_swing_order", false], ["C6", "3", "gt", "2", "observed_swing_order", false], ["C7", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["Caption says uptrend; drawing rejects down at 3", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P133-D3", name: "Three-touch rising highs, line", variant: "line", page: 133, dir: "bearish", binder: "pivots", cm: true, points: [["a", 5], ["1", 55], ["2", 70], ["3", 100], ["E", 30]], types: { "1": "H", "2": "H", "3": "H" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "gt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "2", "gt", "1", "observed_swing_order", false], ["C6", "3", "gt", "2", "observed_swing_order", false], ["C7", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P133-D4", name: "Panel 1: trendline plus horizontal confluence", variant: "line", page: 133, dir: "bullish", binder: "pivots", cm: true, points: [["a", 5], ["K", 45], ["h", 80], ["1", 58], ["3", 45], ["E", 100]], types: { K: "H", "1": "L" }, rel: [["C1", "3", "equal_within_tolerance", "K", "drawn", true], ["C2", "3", "lt", "1", "drawn", true], ["C3", "E", "gt", "h", "drawn", true], ["C4", "K", "gt", "a", "observed_swing_order", false], ["C5", "h", "gt", "K", "observed_swing_order", false], ["C6", "1", "lt", "h", "observed_swing_order", false], ["C7", "3", "lt", "1", "observed_swing_order", false], ["C8", "E", "gt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "3"], label: "1-3" }, { type: "horizontal", anchors: ["K"], label: "2" }], labels: ["1:", "1", "2 (marks the horizontal line)", "3"], place: { "1": "1", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Buy at circle 3"], unresolved: ["2 labels a level, not a second swing touch", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P133-D8", name: "Unnumbered neckline and support, candles", variant: "candle", page: 133, dir: "bearish", binder: "pivots", cm: true, points: [["a", 30], ["n1", 70], ["s", 45], ["h", 100], ["s2", 45], ["n2", 70], ["E", 0]], rel: [["C1", "h", "gt", "n1", "drawn", true], ["C2", "E", "lt", "s", "drawn", true], ["C3", "n1", "gt", "a", "observed_swing_order", false], ["C4", "s", "lt", "n1", "observed_swing_order", false], ["C5", "h", "gt", "s", "observed_swing_order", false], ["C6", "s2", "lt", "h", "observed_swing_order", false], ["C7", "n2", "gt", "s2", "observed_swing_order", false], ["C8", "E", "lt", "n2", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["n1", "n2"], label: "neckline" }, { type: "horizontal", anchors: ["s"], label: "support" }], labels: ["ZBTC"], detect: ["C1", "C2"], unresolved: ["No entry or numbers drawn", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P133-D9", name: "Unnumbered neckline and support, line", variant: "line", page: 133, dir: "bearish", binder: "pivots", cm: true, points: [["a", 30], ["n1", 70], ["s", 45], ["h", 100], ["s2", 45], ["n2", 68], ["E", 0]], rel: [["C1", "h", "gt", "n1", "drawn", true], ["C2", "E", "lt", "s", "drawn", true], ["C3", "n1", "gt", "a", "observed_swing_order", false], ["C4", "s", "lt", "n1", "observed_swing_order", false], ["C5", "h", "gt", "s", "observed_swing_order", false], ["C6", "s2", "lt", "h", "observed_swing_order", false], ["C7", "n2", "gt", "s2", "observed_swing_order", false], ["C8", "E", "lt", "n2", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["n1", "n2"], label: "neckline" }, { type: "horizontal", anchors: ["s"], label: "support" }], labels: ["ZBTC"], detect: ["C1", "C2"], unresolved: ["No entry or numbers drawn", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P134-D1", name: "Inducement and key level, sell", variant: "line", page: 134, dir: "bearish", binder: "pivots", cm: true, points: [["a", 65], ["H", 100], ["I", 65], ["L", 5], ["m", 55], ["n", 40], ["T", 80], ["E", 20]], rel: [["C1", "L", "lt", "I", "drawn", true], ["C2", "T", "gt", "I", "drawn", true], ["C3", "T", "lt", "H", "drawn", true], ["C4", "H", "gt", "a", "observed_swing_order", false], ["C5", "I", "lt", "H", "observed_swing_order", false], ["C6", "L", "lt", "I", "observed_swing_order", false], ["C7", "m", "gt", "L", "observed_swing_order", false], ["C8", "n", "lt", "m", "observed_swing_order", false], ["C9", "T", "gt", "n", "observed_swing_order", false], ["C10", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["I"], label: "INDUCEMENT" }, { type: "horizontal", anchors: ["T"], label: "KEY LEVEL" }], labels: ["INDUCEMENT", "KEY LEVEL", "(With Inducement)"], place: { I: "INDUCEMENT" }, detect: ["C1", "C2", "C3"], entry: ["At key level after inducement swept"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P134-D2", name: "Multi-trendline panel 1", variant: "line", page: 134, dir: "bearish", binder: "pivots", cm: true, points: [["a", 35], ["1", 5], ["2", 18], ["h", 100], ["b", 70], ["3", 100], ["E", 30]], types: { "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "equal_within_tolerance", "h", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "2", "gt", "1", "observed_swing_order", false], ["C6", "h", "gt", "2", "observed_swing_order", false], ["C7", "b", "lt", "h", "observed_swing_order", false], ["C8", "3", "gt", "b", "observed_swing_order", false], ["C9", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }, { type: "horizontal", anchors: ["h"], label: "level" }], labels: ["1:", "1", "2", "3", "9M or TM label"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at circle 3"], unresolved: ["Level label unreadable", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P134-D3", name: "Multi-trendline panel 2", variant: "candle", page: 134, dir: "bearish", binder: "pivots", cm: true, points: [["a", 35], ["1", 5], ["2", 18], ["h", 100], ["b", 70], ["3", 100], ["E", 10]], types: { "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "equal_within_tolerance", "h", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "2", "gt", "1", "observed_swing_order", false], ["C6", "h", "gt", "2", "observed_swing_order", false], ["C7", "b", "lt", "h", "observed_swing_order", false], ["C8", "3", "gt", "b", "observed_swing_order", false], ["C9", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }, { type: "horizontal", anchors: ["h"], label: "level" }], labels: ["1", "2", "3", "9M or TM label"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at circle 3"], unresolved: ["Level label unreadable", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P134-D4", name: "Multi-trendline panel 3", variant: "candle", page: 134, dir: "bearish", binder: "pivots", cm: true, points: [["a", 30], ["1", 5], ["2", 18], ["h", 95], ["b", 65], ["3", 95], ["E", 0]], types: { "2": "L" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "equal_within_tolerance", "h", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "2", "gt", "1", "observed_swing_order", false], ["C6", "h", "gt", "2", "observed_swing_order", false], ["C7", "b", "lt", "h", "observed_swing_order", false], ["C8", "3", "gt", "b", "observed_swing_order", false], ["C9", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }, { type: "horizontal", anchors: ["h"], label: "level" }], labels: ["3:", "1", "2", "3", "green box"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at circle 3"], unresolved: ["Level label unreadable", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D1", name: "Sheet panel U1, rising highs", variant: "line", page: 135, dir: "bearish", binder: "pivots", cm: true, points: [["a", 5], ["1", 45], ["b", 15], ["2", 65], ["c", 30], ["3", 85], ["E", 0]], rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "gt", "a", "observed_swing_order", false], ["C4", "b", "lt", "1", "observed_swing_order", false], ["C5", "2", "gt", "b", "observed_swing_order", false], ["C6", "c", "lt", "2", "observed_swing_order", false], ["C7", "3", "gt", "c", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D2", name: "Sheet panel U2, broken rising lows", variant: "line", page: 135, dir: "bearish", binder: "pivots", cm: true, points: [["a", 55], ["1", 30], ["h", 75], ["2", 40], ["H", 95], ["b", 20], ["3", 58], ["E", 0]], rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "b", "lt", "2", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "H", "gt", "2", "observed_swing_order", false], ["C8", "b", "lt", "H", "observed_swing_order", false], ["C9", "3", "gt", "b", "observed_swing_order", false], ["C10", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D3", name: "Sheet panel U3, falling highs", variant: "line", page: 135, dir: "bearish", binder: "pivots", cm: true, points: [["a", 45], ["1", 95], ["b", 30], ["2", 75], ["c", 10], ["3", 55], ["E", 0]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "gt", "a", "observed_swing_order", false], ["C4", "b", "lt", "1", "observed_swing_order", false], ["C5", "2", "gt", "b", "observed_swing_order", false], ["C6", "c", "lt", "2", "observed_swing_order", false], ["C7", "3", "gt", "c", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D4", name: "Sheet panel U4, spike above line", variant: "line", page: 135, dir: "bearish", binder: "pivots", cm: true, points: [["a", 10], ["1", 40], ["b", 20], ["2", 50], ["c", 30], ["H", 100], ["d", 25], ["3", 80], ["E", 0]], rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "H", "gt", "3", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "gt", "a", "observed_swing_order", false], ["C5", "b", "lt", "1", "observed_swing_order", false], ["C6", "2", "gt", "b", "observed_swing_order", false], ["C7", "c", "lt", "2", "observed_swing_order", false], ["C8", "H", "gt", "c", "observed_swing_order", false], ["C9", "d", "lt", "H", "observed_swing_order", false], ["C10", "3", "gt", "d", "observed_swing_order", false], ["C11", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D5", name: "Sheet panel U5, flat base then third touch", variant: "line", page: 135, dir: "bearish", binder: "pivots", cm: true, points: [["a", 50], ["1", 30], ["h", 80], ["H", 95], ["b", 28], ["2", 65], ["c", 28], ["3", 80], ["E", 0]], types: { h: "H", H: "H" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "b", "equal_within_tolerance", "1", "drawn", true], ["C3", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "H", "gt", "h", "observed_swing_order", false], ["C7", "b", "lt", "H", "observed_swing_order", false], ["C8", "2", "gt", "b", "observed_swing_order", false], ["C9", "c", "lt", "2", "observed_swing_order", false], ["C10", "3", "gt", "c", "observed_swing_order", false], ["C11", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }, { type: "horizontal", anchors: ["1"], label: "base" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2", "C3"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D6", name: "Sheet panel L1, mirrored, falling lows", variant: "line", page: 135, dir: "bullish", binder: "pivots", cm: true, points: [["a", 90], ["1", 55], ["h", 80], ["2", 35], ["h2", 65], ["C", 15], ["E", 95]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "C", "lt", "2", "drawn", true], ["C3", "C", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C4", "1", "lt", "a", "observed_swing_order", false], ["C5", "h", "gt", "1", "observed_swing_order", false], ["C6", "2", "lt", "h", "observed_swing_order", false], ["C7", "h2", "gt", "2", "observed_swing_order", false], ["C8", "C", "lt", "h2", "observed_swing_order", false], ["C9", "E", "gt", "C", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "C", "time runs right to left"], place: { "1": "1", "2": "2", C: "C" }, detect: ["C1", "C2", "C3"], entry: ["Buy at C"], unresolved: ["Mirrored drawing; C sits in the third-touch position (text calls C a confirmation candle after point 3)", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D7", name: "Sheet panel L2, mirrored, broken falling highs", variant: "line", page: 135, dir: "bullish", binder: "pivots", cm: true, points: [["a", 50], ["1", 75], ["b", 25], ["2", 65], ["c", 10], ["h", 85], ["C", 45], ["E", 100]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "C", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "gt", "a", "observed_swing_order", false], ["C4", "b", "lt", "1", "observed_swing_order", false], ["C5", "2", "gt", "b", "observed_swing_order", false], ["C6", "c", "lt", "2", "observed_swing_order", false], ["C7", "h", "gt", "c", "observed_swing_order", false], ["C8", "C", "lt", "h", "observed_swing_order", false], ["C9", "E", "gt", "C", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "C", "time runs right to left"], place: { "1": "1", "2": "2", C: "C" }, detect: ["C1", "C2"], entry: ["Buy at C"], unresolved: ["Mirrored drawing", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D8", name: "Sheet panel L3, mirrored, rising lows", variant: "line", page: 135, dir: "bullish", binder: "pivots", cm: true, points: [["a", 60], ["1", 10], ["h", 55], ["2", 22], ["h2", 75], ["C", 35], ["E", 100]], rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "C", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "h", "gt", "1", "observed_swing_order", false], ["C5", "2", "lt", "h", "observed_swing_order", false], ["C6", "h2", "gt", "2", "observed_swing_order", false], ["C7", "C", "lt", "h2", "observed_swing_order", false], ["C8", "E", "gt", "C", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "C", "time runs right to left"], place: { "1": "1", "2": "2", C: "C" }, detect: ["C1", "C2"], entry: ["Buy at C"], unresolved: ["Mirrored drawing", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D9", name: "Sheet panel L4, mirrored, falling lows with cap", variant: "line", page: 135, dir: "bullish", binder: "pivots", cm: true, points: [["a", 80], ["1", 50], ["h", 75], ["2", 35], ["h2", 65], ["C", 10], ["E", 95]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "C", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "h", "gt", "1", "observed_swing_order", false], ["C5", "2", "lt", "h", "observed_swing_order", false], ["C6", "h2", "gt", "2", "observed_swing_order", false], ["C7", "C", "lt", "h2", "observed_swing_order", false], ["C8", "E", "gt", "C", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }, { type: "horizontal", anchors: ["h2"], label: "cap" }], labels: ["1", "2", "C", "time runs right to left"], place: { "1": "1", "2": "2", C: "C" }, detect: ["C1", "C2"], entry: ["Buy at C"], unresolved: ["Mirrored drawing", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D10", name: "Sheet panel L5, mirrored, one high then lows", variant: "line", page: 135, dir: "bullish", binder: "pivots", cm: true, points: [["a", 60], ["1", 85], ["b", 5], ["p", 40], ["2", 30], ["h", 80], ["C", 15], ["E", 100]], rel: [["C1", "2", "lt", "1", "drawn", true], ["C2", "C", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "gt", "a", "observed_swing_order", false], ["C4", "b", "lt", "1", "observed_swing_order", false], ["C5", "p", "gt", "b", "observed_swing_order", false], ["C6", "2", "lt", "p", "observed_swing_order", false], ["C7", "h", "gt", "2", "observed_swing_order", false], ["C8", "C", "lt", "h", "observed_swing_order", false], ["C9", "E", "gt", "C", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "C", "time runs right to left"], place: { "1": "1", "2": "2", C: "C" }, detect: ["C1", "C2"], entry: ["Buy at C"], unresolved: ["Mirrored drawing", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P135-D11", name: "Inducement and key level, buy", variant: "line", page: 135, dir: "bullish", binder: "pivots", cm: true, points: [["a", 35], ["s", 5], ["I", 35], ["p", 55], ["H", 100], ["m", 60], ["T", 20], ["E", 80]], types: { a: "H", I: "L" }, rel: [["C1", "T", "lt", "I", "drawn", true], ["C2", "T", "gt", "s", "drawn", true], ["C3", "E", "gt", "I", "drawn", true], ["C4", "s", "lt", "a", "observed_swing_order", false], ["C5", "I", "gt", "s", "observed_swing_order", false], ["C6", "p", "gt", "I", "observed_swing_order", false], ["C7", "H", "gt", "p", "observed_swing_order", false], ["C8", "m", "lt", "H", "observed_swing_order", false], ["C9", "T", "lt", "m", "observed_swing_order", false], ["C10", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["I"], label: "INDUCEMENT" }, { type: "horizontal", anchors: ["T"], label: "KEY LEVEL" }], labels: ["INDUCEMENT", "KEY LEVEL", "(With Inducement)"], place: { I: "INDUCEMENT" }, detect: ["C1", "C2", "C3"], entry: ["At key level after inducement swept"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P138-D1", name: "MSS with fib ticks, swing circles", variant: "real_candle", page: 138, dir: "bullish", binder: "pivots", points: [["a", 100], ["m", 35], ["L", 5], ["top", 80], ["E", 65]], types: { m: "H" }, rel: [["C1", "L", "lt", "m", "drawn", true], ["C2", "top", "gt", "m", "drawn", true], ["C3", "m", "lt", "a", "observed_swing_order", false], ["C4", "L", "lt", "m", "observed_swing_order", false], ["C5", "top", "gt", "L", "observed_swing_order", false], ["C6", "E", "gt", "top", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["m"], label: "MSS" }, { type: "fibonacci", anchors: ["L", "top"] }], labels: ["MSS", "level ticks"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P138-D2", name: "MSS with fib drag note", variant: "real_candle", page: 138, dir: "bullish", binder: "pivots", points: [["a", 100], ["m", 35], ["L", 5], ["top", 80], ["E", 35]], types: { m: "H" }, rel: [["C1", "L", "lt", "m", "drawn", true], ["C2", "top", "gt", "m", "drawn", true], ["C3", "m", "lt", "a", "observed_swing_order", false], ["C4", "L", "lt", "m", "observed_swing_order", false], ["C5", "top", "gt", "L", "observed_swing_order", false], ["C6", "E", "lt", "top", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["m"], label: "MSS" }, { type: "fibonacci", anchors: ["L", "top"] }], labels: ["MSS", "(Drag The Fib From Down To Up)"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P139-D1", name: "MSS key-level box, candles", variant: "real_candle", page: 139, dir: "bullish", binder: "pivots", cm: true, points: [["a", 100], ["m", 45], ["L", 5], ["top", 65], ["K", 15], ["E", 50]], types: { m: "H" }, rel: [["C1", "L", "lt", "K", "drawn", true], ["C2", "top", "gt", "m", "drawn", true], ["C3", "m", "lt", "a", "observed_swing_order", false], ["C4", "L", "lt", "m", "observed_swing_order", false], ["C5", "top", "gt", "L", "observed_swing_order", false], ["C6", "K", "lt", "top", "observed_swing_order", false], ["C7", "E", "gt", "K", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["K"], label: "(KEY LEVEL)" }, { type: "horizontal", anchors: ["m"], label: "MSS" }], labels: ["MSS", "(KEY LEVEL)", "level ticks"], detect: ["C1", "C2"], entry: ["At key level"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P139-D2", name: "MSS key-level, for bullish", variant: "line", page: 139, dir: "bullish", binder: "pivots", cm: true, points: [["a", 50], ["p", 70], ["L1", 25], ["m", 60], ["L", 5], ["top", 80], ["K", 20], ["E", 100]], rel: [["C1", "L", "lt", "L1", "drawn", true], ["C2", "top", "gt", "m", "drawn", true], ["C3", "K", "gt", "L", "drawn", true], ["C4", "p", "gt", "a", "observed_swing_order", false], ["C5", "L1", "lt", "p", "observed_swing_order", false], ["C6", "m", "gt", "L1", "observed_swing_order", false], ["C7", "L", "lt", "m", "observed_swing_order", false], ["C8", "top", "gt", "L", "observed_swing_order", false], ["C9", "K", "lt", "top", "observed_swing_order", false], ["C10", "E", "gt", "K", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["K"], label: "(KEY LEVEL)" }, { type: "horizontal", anchors: ["m"], label: "MSS" }], labels: ["MSS", "(KEY LEVEL)", "(For Bullish)"], detect: ["C1", "C2", "C3"], entry: ["At key level"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P139-D3", name: "Three-touch broken rising lows, candles", variant: "candle", page: 139, dir: "bearish", binder: "pivots", cm: true, points: [["a", 35], ["1", 20], ["h", 70], ["2", 50], ["H", 100], ["3", 80], ["E", 0]], types: { "3": "H" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "h", "gt", "1", "observed_swing_order", false], ["C5", "2", "lt", "h", "observed_swing_order", false], ["C6", "H", "gt", "2", "observed_swing_order", false], ["C7", "3", "lt", "H", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2"], entry: ["Sell at 3"], unresolved: ["Caption calls this an MSS box", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P139-D4", name: "Three-touch broken rising lows, line", variant: "line", page: 139, dir: "bearish", binder: "pivots", cm: true, points: [["a", 35], ["1", 20], ["h", 70], ["2", 50], ["H", 100], ["3", 80], ["E", 0]], types: { "3": "H" }, rel: [["C1", "2", "gt", "1", "drawn", true], ["C2", "3", "on_line_within_tolerance", ["1", "2"], "drawn", true], ["C3", "1", "lt", "a", "observed_swing_order", false], ["C4", "h", "gt", "1", "observed_swing_order", false], ["C5", "2", "lt", "h", "observed_swing_order", false], ["C6", "H", "gt", "2", "observed_swing_order", false], ["C7", "3", "lt", "H", "observed_swing_order", false], ["C8", "E", "lt", "3", "observed_swing_order", false]], lines: [{ type: "trendline", anchors: ["1", "2"], label: "TL" }], labels: ["1", "2", "3"], place: { "1": "1", "2": "2", "3": "3" }, detect: ["C1", "C2"], entry: ["Sell at 3"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P139-D5", name: "SBR basic slide", variant: "line", page: 139, dir: "bearish", binder: "pivots", cm: true, points: [["a", 100], ["S", 45], ["H", 75], ["L", 10], ["T", 45], ["E", 20]], rel: [["C1", "L", "lt", "S", "drawn", true], ["C2", "T", "equal_within_tolerance", "S", "drawn", true], ["C3", "S", "lt", "a", "observed_swing_order", false], ["C4", "H", "gt", "S", "observed_swing_order", false], ["C5", "L", "lt", "H", "observed_swing_order", false], ["C6", "T", "gt", "L", "observed_swing_order", false], ["C7", "E", "lt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "SBR [Support Become Resistance]" }], labels: ["SBR [Support Become Resistance]", "Indonesian note"], place: { T: "SBR" }, detect: ["C1", "C2"], entry: ["Arrow at retest"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P140-D1", name: "Fibo Circle + Key panel (a), QM chart", variant: "real_candle", page: 140, dir: "bearish", binder: "pivots", cm: true, points: [["a", 60], ["L", 10], ["QM", 80], ["b", 50], ["r", 80], ["E", 5]], rel: [["C1", "r", "equal_within_tolerance", "QM", "drawn", true], ["C2", "L", "lt", "a", "observed_swing_order", false], ["C3", "QM", "gt", "L", "observed_swing_order", false], ["C4", "b", "lt", "QM", "observed_swing_order", false], ["C5", "r", "gt", "b", "observed_swing_order", false], ["C6", "E", "lt", "r", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["QM"], label: "QM" }], labels: ["QM"], place: { QM: "QM" }, detect: ["C1"], unresolved: ["Shows no circle", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P140-D2", name: "Resistance basic, line", variant: "line", page: 140, dir: "bearish", binder: "pivots", cm: true, points: [["a", 15], ["R", 90], ["E", 10]], rel: [["C1", "R", "gt", "a", "drawn", true], ["C2", "R", "gt", "E", "drawn", true], ["C3", "R", "gt", "a", "observed_swing_order", false], ["C4", "E", "lt", "R", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "Resistance" }], labels: ["Resistance", "Basic MSNR", "Indonesian note"], detect: ["C1", "C2"], unresolved: ["Caption calls this a Fibo Circle", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P140-D3", name: "Resistance basic, candles", variant: "candle", page: 140, dir: "bearish", binder: "candles", cm: true, points: [["C1c", 80], ["C2o", 80], ["C2c", 30], ["C3c", 10]], fields: { C1c: [0, "c"], C2o: [1, "o"], C2c: [1, "c"], C3c: [2, "c"] }, rel: [["C1", "C2c", "lt", "C2o", "drawn", true], ["C2", "C2o", "equal_within_tolerance", "C1c", "observed_swing_order", false], ["C3", "C2c", "lt", "C2o", "observed_swing_order", false], ["C4", "C3c", "lt", "C2c", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1c"], label: "Resistance" }], labels: ["Resistance"], place: { C1c: "Resistance" }, detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P142-D1", name: "RBS support candle chart", variant: "chart", page: 142, dir: "bullish", binder: "pivots", cm: true, points: [["h", 80], ["S", 30], ["a", 10], ["b", 45], ["E", 100]], rel: [["C1", "E", "gt", "h", "drawn", true], ["C2", "S", "lt", "h", "observed_swing_order", false], ["C3", "a", "lt", "S", "observed_swing_order", false], ["C4", "b", "gt", "a", "observed_swing_order", false], ["C5", "E", "gt", "b", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["S"], label: "RBS (SUPPORT)" }], labels: ["RBS (SUPPORT)"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P143-D1", name: "RBS with marked retest", variant: "candle", page: 143, dir: "bullish", binder: "pivots", cm: true, points: [["a", 5], ["R", 60], ["p", 30], ["T", 60], ["E", 100]], types: { T: "L" }, rel: [["C1", "T", "equal_within_tolerance", "R", "drawn", true], ["C2", "E", "gt", "R", "drawn", true], ["C3", "R", "gt", "a", "observed_swing_order", false], ["C4", "p", "lt", "R", "observed_swing_order", false], ["C5", "T", "gt", "p", "observed_swing_order", false], ["C6", "E", "gt", "T", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["R"], label: "RBS Resistance Become Support" }], labels: ["RBS Resistance Become Support"], place: { T: "RBS" }, detect: ["C1", "C2"], entry: ["At dot"], unresolved: ["Caption calls this a Fibo Circle chart", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "No tolerance is given", "Timeframe is not given"] },
    { id: "ALC-P148-D1", name: "CRT with entry below CRT L", variant: "candle", page: 148, dir: "bullish", binder: "candles", points: [["C1h", 60], ["C1l", 25], ["sw", 10], ["c3", 55], ["E", 100]], fields: { C1h: [0, "h"], C1l: [0, "l"], sw: [1, "l"], c3: [2, "c"], E: [3, "c"] }, rel: [["C1", "sw", "lt", "C1l", "stated p148", true], ["C2", "c3", "gt", "C1l", "stated p148", true], ["C3", "E", "gt", "C1h", "drawn", true], ["C4", "C1l", "lt", "C1h", "observed_swing_order", false], ["C5", "sw", "lt", "C1l", "observed_swing_order", false], ["C6", "c3", "gt", "sw", "observed_swing_order", false], ["C7", "E", "gt", "c3", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1h"], label: "CRT H" }, { type: "horizontal", anchors: ["C1l"], label: "CRT L" }], zones: [{ type: "zone", anchors: ["sw"] }], labels: ["CRT H", "CRT L", "(Entry)"], place: { sw: "(Entry)" }, detect: ["C1", "C2", "C3"], entry: ["Sweep below CRT L and close back inside"], unresolved: ["The entry zone has only one edge on the drawing", "No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P149-D1", name: "CRT draw from high to low", variant: "candle", page: 149, dir: "bullish", binder: "candles", points: [["C1h", 60], ["C1l", 25], ["sw", 10], ["c3", 55], ["E", 100]], fields: { C1h: [0, "h"], C1l: [0, "l"], sw: [1, "l"], c3: [2, "c"], E: [3, "c"] }, rel: [["C1", "sw", "lt", "C1l", "drawn", true], ["C2", "E", "gt", "C1h", "drawn", true], ["C3", "C1l", "lt", "C1h", "observed_swing_order", false], ["C4", "sw", "lt", "C1l", "observed_swing_order", false], ["C5", "c3", "gt", "sw", "observed_swing_order", false], ["C6", "E", "gt", "c3", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1h"], label: "CRT H" }, { type: "horizontal", anchors: ["C1l"], label: "CRT L" }, { type: "fibonacci", anchors: ["C1h", "C1l"] }], labels: ["CRT H", "CRT L", "(DRAW FROM HIGH TO LOW)"], detect: ["C1", "C2"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] },
    { id: "ALC-P150-D1", name: "CRT FIB", variant: "candle", page: 150, dir: "bullish", binder: "candles", points: [["C1h", 60], ["C1l", 20], ["c3", 95]], fields: { C1h: [0, "h"], C1l: [0, "l"], c3: [1, "c"] }, rel: [["C1", "c3", "gt", "C1h", "drawn", true], ["C2", "C1l", "lt", "C1h", "observed_swing_order", false], ["C3", "c3", "gt", "C1l", "observed_swing_order", false]], lines: [{ type: "horizontal", anchors: ["C1h"], label: "CRT H" }, { type: "horizontal", anchors: ["C1l"], label: "CRT L" }], labels: ["CRT FIB", "CRT H", "CRT L"], detect: ["C1"], unresolved: ["No invalidation rule is given by this drawing", "Point levels are estimated by eye, not traced", "Timeframe is not given"] }
  ],
  catalogue: [
    { id: "ALC-P111-D1, ALC-P111-D2", name: "RESISTANCE - CLASSIA A (repeat)", page: 111, reason: "Duplicates of ALC-P14-D1/D2, now evaluated under the page 14 ids.", dup: "ALC-P14" },
    { id: "ALC-P113-D1, ALC-P113-D2", name: "SUPPORT - CLASSIC V (repeat)", page: 113, reason: "Duplicates of ALC-P15-D1/D2, now evaluated under the page 15 ids.", dup: "ALC-P15" },
    { id: "ALC-P58-D3, ALC-P58-D4", name: "Downtrend entry using trendline", page: 58, reason: "Callouts blurry and the roles of points 1, 2, T are ambiguous (rising lows under a falling entry); left unresolved rather than guessed." },
    { id: "ALC-P67-D1..D4, ALC-P89-D1..D4, ALC-P90-D1..D4", name: "CRT buying / selling, 4H candles and 30M entries", page: 67, reason: "Two-timeframe examples (4H range, 30M entry). The candle structure itself is covered by ALC-P66-D1/D2 and ALC-P148-D1; the 4H\u219230M hand-off is not modelled. P88/P89 are repeats of P66/P67." },
    { id: "ALC-P71-D1, ALC-P71-D2, ALC-P72-D1, ALC-P72-D2, ALC-P73-D1, ALC-P73-D2", name: "Quarterly XAMD and QT usage", page: 71, reason: "Depends on quarterly / 90-minute cycle timing that the extract does not define; entry inside M not defined; Thai notes not transcribed." },
    { id: "ALC-P75-D1, ALC-P75-D2, ALC-P76-D2, ALC-P79-D1..D3, ALC-P80-D1..D3, ALC-P81-D1..D3, ALC-P82-D1..D3", name: "MSNR Fib buying / selling, Fibo Story Line (cut stem, ties-neck)", page: 75, reason: "Fibonacci entry ratios are not stated and the 'KEY' return point is not defined; the existing Fibo Storyline strategy keeps handling these with its own assumptions." },
    { id: "ALC-P77-D1, ALC-P77-D2, ALC-P141-D1..D3, ALC-P142-D2, ALC-P142-D3, ALC-P144-D1, ALC-P146-D1, ALC-P147-D1, ALC-P152-D1", name: "Fibo Circle + Key, 45-degree tools, Ts", page: 77, reason: "Circle anchor rule and 45-degree drag geometry are not precise in the extract; page 152 text says low-to-high while the chart says high-to-low. Discretionary visual aids, left unresolved." },
    { id: "ALC-P83-D1..D3, ALC-P84-D1..D3", name: "Adding a second buy / sell order", page: 83, reason: "Order management across HTF and LTF, not a chart structure on one timeframe." },
    { id: "ALC-P88-D1, ALC-P88-D2", name: "CRT candle structure (repeat)", page: 88, reason: "Duplicates of ALC-P66-D1/D2.", dup: "ALC-P66" },
    { id: "ALC-P92-D1..D4, ALC-P94-D1..D4, ALC-P95-D1, ALC-P95-D2", name: "13:00 range / OB / SNR formations on XAUUSD, BTCUSD, US30", page: 92, reason: "Time-boxed to the 13:00 / 14:00 / 15:00 New York candles; page 93 session clocks conflict. The existing CRT (NY 1H/15M) strategy already models this; not duplicated as a drawing." },
    { id: "ALC-P97-D1, ALC-P98-D1, ALC-P99-D1, ALC-P100-D1, ALC-P101-D1, ALC-P102-D1, ALC-P103-D1, ALC-P104-D1", name: "Buy / sell setup EX1-EX4 (H1 POI, M5/M3 shift, IDM, OCL/SBR, QT)", page: 97, reason: "Multi-timeframe confluence stack (H1 POI with M5/M3 entry); handled by the existing Master confluence strategy and not drawable from one timeframe." },
    { id: "ALC-P108-D1..D4", name: "Candle anatomy (repeat)", page: 108, reason: "Duplicates of ALC-P05-D1..D4; illustrations only.", dup: "ALC-P05" },
    { id: "ALC-P111-D3, ALC-P111-D4", name: "QML reversal bullish (repeat)", page: 111, reason: "Duplicates of ALC-P31-D1/D2.", dup: "ALC-P31" },
    { id: "ALC-P116-D1, ALC-P116-D2", name: "SBR (repeat)", page: 116, reason: "Duplicates of ALC-P21-D1/D2.", dup: "ALC-P21" },
    { id: "ALC-P119-D2, ALC-P119-D3", name: "QML bearish (repeat)", page: 119, reason: "Duplicates of ALC-P30-D1/D2.", dup: "ALC-P30" },
    { id: "ALC-P128-D1", name: "POI legend", page: 128, reason: "Defines colour order only." },
    { id: "ALC-P130-D2, ALC-P130-D3", name: "OCL chart pattern / OB inset (repeat)", page: 130, reason: "Duplicates of ALC-P19-D1 (evaluated) and ALC-P19-D2 (inset, no conditions).", dup: "ALC-P19" },
    { id: "ALC-P131-D1..D3, ALC-P132-D1..D3", name: "Trendline keys 1 and 4 (repeats)", page: 131, reason: "Duplicates of ALC-P46-D1..D3 and ALC-P55-D1..D3.", dup: "ALC-P46" },
    { id: "ALC-P133-D5, ALC-P133-D6, ALC-P133-D7", name: "Panels 2-4: trendline plus horizontal confluence", page: 133, reason: "Their conditions reference a level K that is not among the drawn points; UNKNOWN by construction." },
    { id: "ALC-P142-D4, ALC-P142-D5", name: "RBS (repeat)", page: 142, reason: "Duplicates of ALC-P22-D1/D2.", dup: "ALC-P22" },
    { id: "ALC-P146-D2", name: "Engulfing OB bearish after sweep (repeat)", page: 146, reason: "Duplicate of ALC-P35-D1, itself unresolved (OB zone defined differently on pp. 34, 35, 125).", dup: "ALC-P35" },
    { id: "ALC-P151-D1..D4", name: "Level legends and high/low stacking templates", page: 151, reason: "Legends without ratios; not chart structures." }
  ]
};

// src/engine/pdf/scan.ts
function parsePattern(r) {
  return {
    id: r.id,
    name: r.name,
    variant: r.variant,
    page: r.page,
    dir: r.dir,
    binder: r.binder,
    timeframe: r.tf ?? null,
    points: r.points.map((p) => ({ id: p[0], est: p[1], role: p[2] })),
    fields: r.fields,
    types: r.types,
    rel: r.rel.map((x) => ({ id: x[0], left: x[1], op: x[2], right: x[3], source: x[4], required: x[5] })),
    lines: r.lines ?? [],
    zones: r.zones ?? [],
    labels: r.labels ?? [],
    place: r.place,
    detect: r.detect ?? [],
    entry: r.entry ?? [],
    unresolved: r.unresolved ?? [],
    verification: r.verification ?? "estimated_by_eye",
    dup: r.dup ?? null,
    captionMismatch: !!r.cm
  };
}
var A = patterns_a_default;
var B = patterns_b_default;
var PDF_PATTERNS = [...A.patterns, ...B.patterns].map(parsePattern);
var PDF_CATALOGUE = [...A.catalogue ?? [], ...B.catalogue ?? []];
var isLineVariant = (variant) => /line/.test(variant) && !/candle/.test(variant);
function findPivots(c, useClose, w = SWING_WINDOW) {
  const out = [];
  const n = c.length;
  const hi = (k) => useClose ? c[k].c : c[k].h;
  const lo = (k) => useClose ? c[k].c : c[k].l;
  for (let i = w; i < n; i++) {
    const right = Math.min(w, n - 1 - i);
    let isH = true;
    let isL = true;
    for (let k = i - w; k <= i + right && (isH || isL); k++) {
      if (k === i) continue;
      if (k < i ? hi(k) > hi(i) : hi(k) >= hi(i)) isH = false;
      if (k < i ? lo(k) < lo(i) : lo(k) <= lo(i)) isL = false;
    }
    const live = right < w;
    if (isH) out.push({ i, price: hi(i), type: "H", live });
    if (isL) out.push({ i, price: lo(i), type: "L", live });
  }
  return out;
}
function pointTypes(p) {
  const n = p.points.length;
  return p.points.map((pt, j) => {
    if (p.types?.[pt.id]) return p.types[pt.id];
    const e = pt.est;
    if (e === null) return "any";
    const prev = j > 0 ? p.points[j - 1].est : null;
    const next = j + 1 < n ? p.points[j + 1].est : null;
    if (prev === null && next === null) return "any";
    if (prev === null) return next !== null && e > next ? "H" : "L";
    if (next === null) return e > prev ? "H" : "L";
    if (e > prev && e > next) return "H";
    if (e < prev && e < next) return "L";
    return "any";
  });
}
var opText = {
  gt: ">",
  lt: "<",
  equal_within_tolerance: "\u2248",
  on_line_within_tolerance: "on line",
  candle_direction: "is"
};
function relText(r) {
  if (r.op === "on_line_within_tolerance" && Array.isArray(r.right)) return `${r.left} on line ${r.right[0]}\u2013${r.right[1]}`;
  if (r.op === "candle_direction") return `${r.left} is ${r.right}`;
  return `${r.left} ${opText[r.op]} ${r.right}`;
}
function evalRel(r, res, ctx) {
  if (r.op === "candle_direction") {
    const a2 = res(r.left);
    if (!a2) return null;
    const k = ctx.candles[a2.index];
    if (!k) return null;
    return r.right === "bullish" ? k.c > k.o : r.right === "bearish" ? k.c < k.o : null;
  }
  if (r.op === "on_line_within_tolerance") {
    if (!Array.isArray(r.right)) return null;
    const P = res(r.left);
    const A0 = res(r.right[0]);
    const B0 = res(r.right[1]);
    if (!P || !A0 || !B0 || B0.index === A0.index) return null;
    const slope = (B0.price - A0.price) / (B0.index - A0.index);
    const at = A0.price + slope * (P.index - A0.index);
    return Math.abs(P.price - at) <= ctx.tol;
  }
  const a = res(r.left);
  const b = res(r.right);
  if (!a || !b) return null;
  if (r.op === "gt") return a.price > b.price;
  if (r.op === "lt") return a.price < b.price;
  return Math.abs(a.price - b.price) <= ctx.tol;
}
var NODE_BUDGET = 3e3;
var MAX_SPAN = 260;
var LOOKBACK_PIVOTS = 70;
var RECENT_BARS = 80;
var SWING_WINDOW = 3;
function zigzagOf(piv) {
  const z = [];
  for (const q of piv) {
    const last = z[z.length - 1];
    if (last && last.type === q.type) {
      if (q.type === "H" ? q.price >= last.price : q.price <= last.price) z[z.length - 1] = q;
    } else z.push(q);
  }
  return z;
}
function bindPivots(p, piv, ctx) {
  const z = zigzagOf(piv);
  const types = pointTypes(p);
  const n = p.points.length;
  const required = p.rel.filter((r) => r.required);
  let best = null;
  let bestPartial = null;
  let nodes = 0;
  const resolverFor = (bound) => {
    const map = new Map(bound.map((b) => [b.id, b]));
    return (o) => {
      const b = map.get(o) ?? map.get(o.split(".")[0]);
      return b ? { index: b.index, price: b.price } : null;
    };
  };
  const consistent = (bound) => {
    const res = resolverFor(bound);
    for (const r of required) if (evalRel(r, res, ctx) === false) return false;
    return true;
  };
  const candidates = (from, type) => {
    const out = [];
    const v1 = from + 1;
    const v2 = from + 2;
    if (v1 < z.length && z[v1].i - z[from].i <= MAX_SPAN && (type === "any" || z[v1].type === type)) out.push(v1);
    if (v2 < z.length && z[v2].i - z[from].i <= MAX_SPAN && (type === "any" || z[v2].type === type && z[v1].type !== type)) out.push(v2);
    return out;
  };
  const better = (a, b) => {
    if (!b) return true;
    const la = a.points[a.points.length - 1].index;
    const lb = b.points[b.points.length - 1].index;
    if (la !== lb) return la > lb;
    return a.points[0].index > b.points[0].index;
  };
  const dfs = (j, prevK, bound) => {
    if (nodes++ > NODE_BUDGET) return;
    if (j === n) {
      const b = { points: [...bound], complete: true };
      if (better(b, best)) best = b;
      return;
    }
    if (j === n - 1) {
      const partial = { points: [...bound], complete: false };
      if (better(partial, bestPartial)) bestPartial = partial;
    }
    for (const k of candidates(prevK, types[j])) {
      const q = z[k];
      bound.push({ id: p.points[j].id, index: q.i, price: q.price, live: q.live });
      if (consistent(bound)) dfs(j + 1, k, bound);
      bound.pop();
      if (nodes > NODE_BUDGET) return;
    }
  };
  const start = Math.max(0, z.length - LOOKBACK_PIVOTS);
  for (let k0 = z.length - 1; k0 >= start; k0--) {
    const q = z[k0];
    if (types[0] !== "any" && q.type !== types[0]) continue;
    const bound = [{ id: p.points[0].id, index: q.i, price: q.price, live: q.live }];
    if (!consistent(bound)) continue;
    dfs(1, k0, bound);
    if (nodes > NODE_BUDGET) break;
  }
  return best ?? bestPartial;
}
var FIELD = { o: "o", h: "h", l: "l", c: "c", open: "o", high: "h", low: "l", close: "c" };
function bindCandles(p, c, ctx) {
  const fields = p.fields ?? {};
  const width = Math.max(...Object.values(fields).map((f) => f[0])) + 1;
  const required = p.rel.filter((r) => r.required);
  const resolverAt = (s) => (o) => {
    const [base, dotted] = o.split(".");
    const f = fields[o] ?? fields[base];
    if (!f) return null;
    const k = c[s + f[0]];
    if (!k) return null;
    const fieldName = dotted ? FIELD[dotted] : f[1] === "*" ? "c" : FIELD[f[1]];
    if (!fieldName) return null;
    const v = k[fieldName];
    return typeof v === "number" ? { index: s + f[0], price: v } : null;
  };
  for (let s = c.length - width; s >= Math.max(0, c.length - 400); s--) {
    const res = resolverAt(s);
    let ok = true;
    for (const r of required) {
      if (evalRel(r, res, ctx) !== true) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const points = p.points.map((pt) => {
      const r = res(pt.id) ?? { index: s + (fields[pt.id]?.[0] ?? 0), price: c[s + (fields[pt.id]?.[0] ?? 0)].c };
      return { id: pt.id, index: r.index, price: r.price, live: false };
    });
    return { points, complete: true };
  }
  return null;
}
var DEFAULT_TOLERANCE_ATR = 0.1;
var PROVISIONAL_TOLERANCE_ATR = 0.25;
var needsTolerance = (p) => p.rel.some((r) => r.required && (r.op === "equal_within_tolerance" || r.op === "on_line_within_tolerance"));
function labelFor(p, id) {
  if (p.place?.[id] !== void 0) return p.place[id];
  return p.labels.includes(id) ? id : "";
}
function buildAnnotations(p, b, candles, tf, status, notes) {
  const out = [];
  const color = p.dir === "bullish" ? "buy" : p.dir === "bearish" ? "sell" : "ink";
  const map = new Map(b.points.map((x) => [x.id, x]));
  const anchorOf = (id) => {
    const [base2, dotted] = id.split(".");
    const bp = map.get(id) ?? map.get(base2);
    if (!bp) return null;
    let price = bp.price;
    if (dotted && FIELD[dotted]) {
      const k = candles[bp.index];
      const v = k?.[FIELD[dotted]];
      if (typeof v === "number") price = v;
    }
    return { index: bp.index, time: candles[bp.index]?.t ?? null, price };
  };
  const base = {
    strategyId: "DISCRETIONARY_VISUAL_OVERLAY",
    setupId: `pdf:${p.id}`,
    timeframe: tf,
    lifecycle: "ACTIVE",
    confirmed: status === "MATCHED",
    colorRole: color,
    purpose: `${p.name} (p. ${p.page})`
  };
  const title = p.labels[0] ?? p.name;
  for (const l of p.lines) {
    const anchors = l.anchors.map(anchorOf);
    if (l.type === "horizontal") {
      const a0 = anchors[0];
      if (!a0) continue;
      out.push({ ...base, id: `pdf:${p.id}:line:${l.anchors[0]}`, type: "HORIZONTAL_LINE", category: "levels", label: l.label ?? title, anchors: [a0], style: status === "MATCHED" ? "solid" : "dashed" });
    } else if (l.type === "trendline") {
      const a0 = anchors[0];
      const a1 = anchors[1];
      if (!a0 || !a1 || a1.index === a0.index) {
        notes.push(`Trendline ${l.anchors.join("-")}: second anchor is not marked on the drawing, so no line is drawn.`);
        continue;
      }
      out.push({ ...base, id: `pdf:${p.id}:tl:${l.anchors.join("-")}`, type: "EXTENDED_TRENDLINE", category: "trendlines", label: l.label ?? "TL", anchors: [a0, a1], slope: (a1.price - a0.price) / (a1.index - a0.index), style: status === "MATCHED" ? "solid" : "dashed" });
    } else {
      notes.push(`${l.type.replace("_", " ")} through ${l.anchors.join("-")} is a discretionary tool with no stated geometry; not drawn.`);
    }
  }
  for (const z of p.zones) {
    const anchors = z.anchors.map(anchorOf).filter((a) => !!a);
    if (anchors.length < 2) {
      notes.push(`Zone at ${z.anchors.join("-")} has no second edge on the drawing, so its width is unresolved; not drawn.`);
      continue;
    }
    const prices = anchors.map((a) => a.price);
    out.push({ ...base, id: `pdf:${p.id}:zone:${z.anchors.join("-")}`, type: "ZONE", category: "zones", label: z.label ?? title, anchors: [anchors.reduce((m, a) => a.index < m.index ? a : m)], top: Math.max(...prices), bottom: Math.min(...prices) });
  }
  if (p.binder === "pivots") {
    for (let k = 1; k < b.points.length; k++) {
      const a0 = anchorOf(b.points[k - 1].id);
      const a1 = anchorOf(b.points[k].id);
      if (!a0 || !a1 || a1.index === a0.index) continue;
      out.push({ ...base, id: `pdf:${p.id}:path:${k}`, type: "DIAGONAL_LINE", category: "structure", label: "", anchors: [a0, a1], style: status === "MATCHED" ? "solid" : "dashed" });
    }
  }
  for (const bp of b.points) {
    const a = anchorOf(bp.id);
    if (!a) continue;
    const original = labelFor(p, bp.id);
    const label = original && original !== bp.id ? `${bp.id} \xB7 ${original}` : bp.id;
    out.push({ ...base, id: `pdf:${p.id}:pt:${bp.id}`, type: p.binder === "candles" ? "CANDLE_HIGHLIGHT" : "STRUCTURAL_POINT", category: "structure", label, anchors: [a] });
  }
  return out;
}
function scanPdfPatterns(candles, opts) {
  const n = candles.length;
  const atrArr = n ? atrSeries2(candles) : [0];
  const atr = atrArr[atrArr.length - 1] || 0;
  const tolSet = opts.toleranceAtr !== null && Number.isFinite(opts.toleranceAtr);
  const tolAtr = tolSet ? opts.toleranceAtr : PROVISIONAL_TOLERANCE_ATR;
  const result = { matches: [], toleranceAtr: tolSet ? opts.toleranceAtr : null, atr, candles: n, patternsEvaluated: 0 };
  if (n < 30 || !(atr > 0)) return result;
  const ctx = { tol: tolAtr * atr, candles };
  const live = opts.forming ?? candles[n - 1];
  const liveIndex = opts.forming ? n : n - 1;
  const series = opts.forming ? [...candles, opts.forming] : candles;
  const pivotCache = /* @__PURE__ */ new Map();
  const pivotsFor = (useClose) => {
    const key = useClose ? "c" : "hl";
    let piv = pivotCache.get(key);
    if (!piv) {
      piv = findPivots(candles, useClose);
      if (opts.forming) {
        piv.push({ i: liveIndex, price: useClose ? live.c : live.h, type: "H", live: true });
        piv.push({ i: liveIndex, price: useClose ? live.c : live.l, type: "L", live: true });
      }
      pivotCache.set(key, piv);
    }
    return piv;
  };
  for (const p of PDF_PATTERNS) {
    if (opts.only && !opts.only.includes(p.id)) continue;
    result.patternsEvaluated++;
    const binding = p.binder === "candles" ? bindCandles(p, candles, ctx) : bindPivots(p, pivotsFor(isLineVariant(p.variant)), ctx);
    if (!binding) continue;
    if (n - 1 - binding.points[binding.points.length - 1].index > RECENT_BARS) continue;
    const map = new Map(binding.points.map((x) => [x.id, x]));
    const res = (o) => {
      const [baseId, dotted] = o.split(".");
      const bp = map.get(o) ?? map.get(baseId);
      if (!bp) return null;
      if (dotted && FIELD[dotted]) {
        const v = series[bp.index]?.[FIELD[dotted]];
        if (typeof v === "number") return { index: bp.index, price: v };
      }
      return { index: bp.index, price: bp.price };
    };
    const checks = p.rel.map((r) => {
      const v = evalRel(r, res, ctx);
      return { id: r.id, text: relText(r), required: r.required, source: r.source, state: v === null ? "pending" : v ? "pass" : "fail" };
    });
    const tolNeeded = needsTolerance(p);
    let status;
    let statusNote;
    const lastId = p.points[p.points.length - 1].id;
    if (!binding.complete) {
      status = "FORMING";
      statusNote = `Every point except ${lastId} is on the chart; ${lastId} has not printed yet.`;
    } else if (tolNeeded && !tolSet) {
      status = "UNKNOWN";
      statusNote = "This drawing needs a tolerance for its \u2248 / on-line checks and none is set (the PDF gives none). Set one in the scanner to evaluate it.";
    } else {
      status = "MATCHED";
      statusNote = binding.points.some((x) => x.live) ? "All drawn conditions hold, with the last point on the live candle. Structure only, not a trade." : "All drawn conditions hold on closed candles. Structure only, not a trade.";
    }
    const notes = [];
    const annotations = buildAnnotations(p, binding, series, opts.timeframe, status, notes);
    const unresolved = [...p.unresolved, ...notes];
    if (p.entry.length) unresolved.push(`Entry text on the drawing: "${p.entry.join("; ")}" \u2014 shown for reference, not evaluated.`);
    result.matches.push({
      id: p.id,
      name: p.name,
      page: p.page,
      variant: p.variant,
      direction: p.dir,
      status,
      statusNote,
      timeframe: p.timeframe,
      points: binding.points.map((x) => ({ ...x, label: labelFor(p, x.id), time: series[x.index]?.t ?? null })),
      checks,
      annotations,
      unresolved,
      dup: p.dup,
      verification: p.verification,
      captionMismatch: p.captionMismatch,
      lastIndex: binding.points[binding.points.length - 1].index
    });
  }
  const rank = { MATCHED: 0, FORMING: 1, UNKNOWN: 2 };
  result.matches.sort((a, b) => rank[a.status] - rank[b.status] || b.lastIndex - a.lastIndex || a.page - b.page);
  return result;
}

// src/engine/scan.ts
var PROFILES = [
  { id: "scalp", label: "Scalping: H1, M15, M1", macro: "H1", setup: "M15", entry: "M1" },
  { id: "intra2", label: "Intraday: H4, H1, M5", macro: "H4", setup: "H1", entry: "M5" },
  { id: "intra1", label: "Intraday: D1, H4, M15", macro: "D1", setup: "H4", entry: "M15" },
  { id: "swing", label: "Swing: W1, D1, H1", macro: "W1", setup: "D1", entry: "H1" }
];
var profile = (id) => PROFILES.find((p) => p.id === id) ?? PROFILES[1];
function framesFor(p) {
  const base = [p.macro === "W1" ? "D1" : p.macro, p.setup, p.entry, "D1"];
  if (p.id === "intra2" || p.id === "intra1") {
    base.push("H4", "H1", "M15");
  }
  return [...new Set(base)];
}
function scanFrames(frames, p, symbol, atMs, options) {
  const nowSec = atMs / 1e3;
  const closedFrames = {};
  const formingFrames = {};
  for (const tf of Object.keys(frames)) {
    const arr = frames[tf];
    if (!arr || !arr.length) continue;
    const sp = splitClosed(arr, tf, nowSec);
    closedFrames[tf] = sp.closed;
    if (sp.forming) formingFrames[tf] = sp.forming;
  }
  const small = frames[p.entry] ?? frames[p.setup];
  const setupRaw = frames[p.setup];
  const dailyClosed = closedFrames.D1;
  if (!setupRaw?.length || !small?.length) return null;
  if (!closedFrames.W1 && dailyClosed?.length) {
    const wk = aggregateToWeekly(dailyClosed, nowSec);
    closedFrames.W1 = wk.closed;
    if (wk.forming) formingFrames.W1 = wk.forming;
  }
  if (!closedFrames.H2 && closedFrames.H1?.length) {
    const h2 = aggregateToH2(closedFrames.H1, nowSec);
    closedFrames.H2 = h2.closed;
    if (h2.forming) formingFrames.H2 = h2.forming;
  }
  const viewedTf = options?.viewedTimeframe ?? p.setup;
  const sClosed = closedFrames[viewedTf];
  if (!sClosed || sClosed.length < 40) return null;
  const macro = p.macro === "W1" ? (closedFrames.W1 ?? []).slice(0, -1).length >= 30 ? closedFrames.W1 : closedFrames[p.macro] : closedFrames[p.macro];
  const last = small[small.length - 1];
  const price = last.c;
  const a = analyse({
    setup: sClosed,
    forming: formingFrames[viewedTf],
    macro,
    entry: closedFrames[p.entry],
    daily: dailyClosed,
    price,
    now: new Date(atMs),
    symbol
  });
  const registry = analyzeMultiFrame({
    symbol,
    frames: closedFrames,
    forming: formingFrames,
    viewedTimeframe: viewedTf,
    executionTimeframe: p.entry,
    now: new Date(atMs),
    dataSource: options?.dataSource ?? "LIVE_FEED",
    settings: options?.settings
  });
  const pdf = scanPdfPatterns(sClosed, {
    timeframe: viewedTf,
    toleranceAtr: options?.pdfToleranceAtr === void 0 ? DEFAULT_TOLERANCE_ATR : options.pdfToleranceAtr,
    forming: formingFrames[viewedTf]
  });
  const stale = last.t !== void 0 ? nowSec - (last.t + TIMEFRAME_SECONDS[p.entry]) > Math.max(1800, TIMEFRAME_SECONDS[p.entry]) : false;
  return {
    a,
    registry,
    pdf,
    closed: sClosed,
    forming: formingFrames[viewedTf],
    price,
    stale
  };
}

// src/robot/feed.ts
var URL2 = "wss://api.derivws.com/trading/v1/options/ws/public";
async function wsClass() {
  const g = globalThis;
  if (g.WebSocket) return g.WebSocket;
  const mod = await Promise.resolve().then(() => (init_wrapper(), wrapper_exports));
  return mod.default;
}
async function loadFrames(symbol, frames) {
  const m = market(symbol);
  if (m && !m.feed) throw new Error(`${m.id} has no public feed. The robot cannot read it.`);
  const feedSymbol = m?.feed ?? symbol;
  const fetchFrames = [
    ...new Set(frames.map((f) => f === "W1" ? "D1" : f === "H2" ? "H1" : f))
  ].filter((f) => f in TIMEFRAME_SECONDS && f !== "W1" && f !== "H2");
  if (frames.includes("H2") && !fetchFrames.includes("H1")) fetchFrames.push("H1");
  const WS = await wsClass();
  return new Promise((resolve, reject) => {
    const ws = new WS(URL2);
    const out = {};
    let done = false;
    const end = (err) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
      }
      if (err) reject(err);
      else resolve(out);
    };
    const timer = setTimeout(() => end(new Error("The price feed did not answer within 20 seconds.")), 2e4);
    ws.onopen = () => fetchFrames.forEach(
      (f, i) => ws.send(JSON.stringify({
        ticks_history: feedSymbol,
        style: "candles",
        granularity: TIMEFRAME_SECONDS[f],
        count: 400,
        end: "latest",
        adjust_start_time: 1,
        req_id: i + 1
      }))
    );
    ws.onmessage = (e) => {
      let d;
      try {
        d = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (d.error) return end(new Error(d.error.message));
      if (!d.candles || !d.req_id) return;
      const frame = fetchFrames[d.req_id - 1];
      out[frame] = d.candles.map((k) => ({ t: k.epoch, o: +k.open, h: +k.high, l: +k.low, c: +k.close }));
      if (fetchFrames.every((f) => out[f])) {
        if (frames.includes("H2") && (!out.H2 || !out.H2.length) && out.H1?.length) out.H2 = aggregateToH2(out.H1).closed;
        if (frames.includes("W1") && (!out.W1 || !out.W1.length) && out.D1?.length) out.W1 = aggregateToWeekly(out.D1).closed;
        end();
      }
    };
    ws.onerror = () => end(new Error("Could not reach the Deriv price feed."));
    ws.onclose = () => end(new Error("The price feed closed the connection."));
  });
}
function makeCandleFeed(frames) {
  const cache = /* @__PURE__ */ new Map();
  return async (symbol, frame) => {
    const want = frame;
    let p = cache.get(symbol);
    if (!p) {
      p = loadFrames(symbol, frames);
      cache.set(symbol, p);
      p.catch(() => cache.delete(symbol));
    }
    const all = await p;
    let c = all[want];
    if (!c && want === "H2" && all.H1?.length) c = aggregateToH2(all.H1).closed;
    if (!c && want === "W1" && all.D1?.length) c = aggregateToWeekly(all.D1).closed;
    if (!c?.length) throw new Error(`No ${frame} candles for ${symbol}.`);
    return c;
  };
}

// src/robot/gateway.ts
var DEFAULT_GATEWAY = "https://mt5-gateway-live.netlify.app";
var modeName = (a) => {
  if (typeof a.type === "string" && a.type.startsWith("ACCOUNT_TRADE_MODE")) return a.type;
  if (a.demo === true) return "ACCOUNT_TRADE_MODE_DEMO";
  if (a.tradeMode === 0) return "ACCOUNT_TRADE_MODE_DEMO";
  if (a.tradeMode === 1) return "ACCOUNT_TRADE_MODE_CONTEST";
  if (a.tradeMode === 2) return "ACCOUNT_TRADE_MODE_REAL";
  return a.type ?? "";
};
var normAccount = (a) => {
  const state = a.state ?? "DEPLOYED";
  return {
    _id: String(a.id ?? a._id ?? ""),
    name: a.name ?? "",
    login: String(a.login ?? ""),
    server: a.server ?? "",
    region: a.region ?? "",
    state,
    connectionStatus: a.connectionStatus ?? (state === "DEPLOYED" ? "CONNECTED" : "DISCONNECTED"),
    type: modeName(a),
    version: 5
  };
};
var Gateway = class {
  constructor(base, token, opts = {}) {
    this.accountId = "";
    const b = (base || DEFAULT_GATEWAY).trim().replace(/\/+$/, "");
    if (!/^https?:\/\/[^\s]+$/i.test(b)) throw new Error("The gateway address must start with https://");
    this.base = b;
    this.token = token.trim();
    this.proxy = opts.proxy ?? typeof window !== "undefined";
    this.doFetch = opts.fetch ?? ((u, i) => fetch(u, i));
    this.wait = opts.wait ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }
  /** Reads are retried when busy. Writes never are: a repeat could send an order twice. */
  async call(path, body) {
    for (let n = 0; ; n++) {
      let ok, status, data;
      try {
        if (this.proxy) {
          const res = await this.doFetch("/api/gateway", {
            method: "POST",
            signal: AbortSignal.timeout(6e4),
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ url: this.base, path, method: body ? "POST" : "GET", token: this.token, body })
          });
          const env2 = await res.json();
          ok = !!env2.ok;
          status = env2.status ?? 0;
          data = env2.data;
          if (!status && env2.error) throw new Error(env2.error);
        } else {
          const res = await this.doFetch(this.base + path, {
            method: body ? "POST" : "GET",
            signal: AbortSignal.timeout(body ? 6e4 : 45e3),
            headers: { "auth-token": this.token, Accept: "application/json", ...body ? { "Content-Type": "application/json" } : {} },
            ...body ? { body: JSON.stringify(body) } : {}
          });
          ok = res.ok;
          status = res.status;
          const text = await res.text();
          try {
            data = JSON.parse(text);
          } catch {
            data = text;
          }
        }
      } catch (e) {
        if (body || n >= 2) throw new Error(e instanceof Error && e.message && !/fetch|network|abort|timeout/i.test(e.message) ? e.message : "The gateway did not answer. Check the address and try again.");
        await this.wait(2e3 * (n + 1));
        continue;
      }
      if (ok) return data;
      if (!body && n < 2 && (status === 429 || status >= 500)) {
        await this.wait(5e3 * (n + 1));
        continue;
      }
      if (status === 401) throw new Error("The gateway did not accept the token. Open its dashboard, create a fresh bot token and paste it here.");
      if (status === 403) throw new Error("This gateway token is not allowed to do that. Create one with trading access.");
      if (status === 404) throw new Error("The gateway cannot find this account or symbol. Check that the account is switched on.");
      if (status === 429) throw new Error("The gateway says there were too many requests.");
      const msg = typeof data === "object" && data !== null ? data.error ?? data.message ?? "" : String(data ?? "");
      throw new Error(`Gateway error ${status}${msg ? `: ${String(msg).slice(0, 160)}` : ""}`);
    }
  }
  rpc(method, payload) {
    if (!this.accountId) throw new Error("Account is not open.");
    return this.call(`/api/v1/accounts/${encodeURIComponent(this.accountId)}/rpc/${method}`, payload);
  }
  async accounts() {
    const data = await this.call("/api/v1/accounts");
    const list = Array.isArray(data) ? data : data.accounts ?? [];
    return list.map(normAccount);
  }
  async open(id) {
    const list = await this.accounts();
    const a = list.find((x) => x._id === id);
    if (!a) throw new Error("The gateway cannot find this account. Refresh the list and choose it again.");
    this.accountId = a._id;
    return a;
  }
  async info() {
    const raw0 = await this.rpc("getAccountInformation");
    const raw = raw0.account ?? raw0;
    return {
      equity: Number(raw.equity ?? raw.balance ?? 0),
      balance: Number(raw.balance ?? raw.equity ?? 0),
      currency: raw.currency ?? "USD",
      tradeAllowed: raw.tradeAllowed !== false,
      type: modeName(raw)
    };
  }
  async tickers() {
    const data = await this.rpc("getTickers");
    return Array.isArray(data) ? data : data.tickers ?? [];
  }
  async symbols() {
    const t = await this.tickers();
    return [...new Set(t.map((x) => x.symbol).filter((s) => typeof s === "string" && s.length > 0))];
  }
  positions() {
    return this.rpc("getPositions");
  }
};

// src/robot/config.ts
var LIMITS = { riskPercent: [0.1, 2], maxOpen: [1, 5], dailyLossPercent: [0.5, 6] };
function checkConfig(c) {
  const within = (v, [a, b], n) => {
    if (!Number.isFinite(v) || v < a || v > b) throw new Error(`${n} must be between ${a} and ${b}.`);
    return v;
  };
  if (!["watch", "demo", "real"].includes(c.mode)) throw new Error("Unknown robot mode.");
  if (!Array.isArray(c.markets) || !c.markets.length) throw new Error("Choose at least one market.");
  within(c.riskPercent, LIMITS.riskPercent, "Risk per trade");
  within(c.maxOpen, LIMITS.maxOpen, "Open trades");
  within(c.dailyLossPercent, LIMITS.dailyLossPercent, "Daily loss limit");
  return c;
}

// src/robot/robot.ts
var MAGIC = 480048;
function setupId(marketId, s, day) {
  const key = `${marketId}|${s.engine}|${s.direction}|${s.poi.toPrecision(5)}|${day}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return `ALC_${marketId}_${(h >>> 0).toString(36)}`;
}
function newYorkDay(now) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const v = (t) => p.find((x) => x.type === t)?.value ?? "0";
  const past = (Number(v("hour")) * 3600 + Number(v("minute")) * 60 + Number(v("second"))) * 1e3;
  return { start: new Date(now.getTime() - past), label: `${v("year")}-${v("month")}-${v("day")}` };
}
async function runRobot(raw, d) {
  const cfg = checkConfig(raw);
  const p = profile(cfg.profile);
  const now = d.now();
  const zone = killZone(now);
  const day = newYorkDay(now);
  const log = {
    checkedAt: now.toISOString(),
    mode: "watch",
    state: "",
    markets: 0,
    entries: d.previous?.entries ?? []
  };
  const add = (e) => {
    log.entries = [e, ...log.entries].slice(0, 200);
    d.say(`${e.market} ${e.direction} ${e.result}: ${e.note}`);
  };
  const end = (state) => {
    log.state = state;
    d.say(state);
    return log;
  };
  const idle = async () => {
    if (!d.manual) return end("Outside the kill zones. Nothing to do.");
    const names2 = await d.api.symbols();
    const id = cfg.markets.find((m) => brokerSymbol(m, names2));
    if (!id) return end("Connected, but your broker offers none of the chosen markets.");
    const n = (await d.candles(brokerSymbol(id, names2), p.setup)).length;
    return end(`Connected and working: read ${n} ${id} candles from your broker. Waiting for the next kill zone.`);
  };
  const acc = await d.api.open(d.accountId);
  if (acc.state !== "DEPLOYED") return end("The gateway account is switched off. Open your gateway dashboard and switch it on.");
  if (acc.connectionStatus !== "CONNECTED") return end("The gateway is not connected to your broker right now.");
  if (zone === "OUT_OF_SESSION") return idle();
  const names = await d.api.symbols();
  const seen = new Set(log.entries.filter((e) => e.result !== "skipped").map((e) => e.id));
  let closest = null;
  const problems = [];
  for (const id of cfg.markets) {
    if (!market(id)) continue;
    const weekday = now.getUTCDay();
    if (!isCrypto(id) && (weekday === 0 || weekday === 6)) continue;
    const symbol = brokerSymbol(id, names);
    if (!symbol) {
      problems.push(`${id} is not offered by this broker`);
      continue;
    }
    try {
      const frames = {};
      for (const f of framesFor(p)) {
        if (f === "H2" || f === "W1") continue;
        frames[f] = await d.candles(symbol, f);
      }
      const scan = scanFrames(frames, p, id, d.now().getTime());
      if (!scan) {
        problems.push(`${id} has too little history`);
        continue;
      }
      if (scan.stale) {
        problems.push(`${id} has no fresh prices`);
        continue;
      }
      log.markets++;
      const good = scan.a.setups.filter((s2) => s2.status === "QUALIFIED");
      if (!good.length) {
        const w = scan.a.setups.find((s2) => s2.status === "WAITING");
        const missing = w ? w.checks.filter((c) => c.state !== "pass").length : 99;
        if (w && (!closest || missing < closest.missing)) {
          closest = {
            missing,
            text: `${id} ${w.direction === "BUY" ? "buy" : "sell"}, ${ENGINE_NAMES[w.engine]}, ${missing} condition${missing === 1 ? "" : "s"} missing`
          };
        }
        continue;
      }
      const s = good[0];
      const sid = setupId(id, s, day.label);
      const r = (v) => Number(v.toFixed(market(id)?.decimals ?? 5));
      const note = (result, text) => {
        if (result === "skipped" && log.entries.some((e) => e.id === sid && e.note === text)) return;
        add({
          at: d.now().toISOString(),
          market: id,
          direction: s.direction,
          engine: ENGINE_NAMES[s.engine],
          entry: r(s.entry),
          stop: r(s.stop),
          target: r(s.target),
          result,
          note: text,
          id: sid
        });
      };
      if (good.some((g) => g.direction !== s.direction)) {
        note("skipped", "Buy and sell both qualified, so neither was taken.");
        continue;
      }
      if (seen.has(sid)) continue;
      note("signal", `Watch only (Magic ${MAGIC}): written down, not traded.`);
    } catch (e) {
      problems.push(`${id}: ${e instanceof Error ? e.message : "could not be read"}`);
    }
  }
  log.closest = closest?.text;
  return end(`Checked ${log.markets} of ${cfg.markets.length} markets.${problems.length ? ` ${problems.slice(0, 3).join(". ")}.` : ""}`);
}

// src/robot/main.ts
var env = process.env;
var repo = env.GITHUB_REPOSITORY ?? "";
var LOG = `https://api.github.com/repos/${repo}/contents/log.json`;
var gh = (url, init = {}) => fetch(url, { ...init, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "alchemist-robot" } });
async function main() {
  if (!env.GATEWAY_TOKEN || !env.GATEWAY_ACCOUNT) throw new Error("The gateway secrets are missing. Start the robot again from the app.");
  const cfg = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
  let previous = null, sha;
  const old = await gh(`${LOG}?ref=robot-log`);
  if (old.ok) {
    const f = await old.json();
    sha = f.sha;
    try {
      previous = JSON.parse(Buffer.from(f.content, "base64").toString("utf8"));
    } catch {
    }
  } else if (old.status !== 404) throw new Error("The robot could not read its own log, so it stopped to be safe.");
  let log, failed = false;
  try {
    log = await runRobot(cfg, { api: new Gateway(env.GATEWAY_URL || DEFAULT_GATEWAY, env.GATEWAY_TOKEN, { proxy: false }), accountId: env.GATEWAY_ACCOUNT, candles: makeCandleFeed(framesFor(profile(cfg.profile))), now: () => /* @__PURE__ */ new Date(), say: (s) => console.log(s), previous, manual: env.GITHUB_EVENT_NAME === "workflow_dispatch" });
  } catch (e) {
    failed = true;
    log = { checkedAt: (/* @__PURE__ */ new Date()).toISOString(), mode: cfg.mode, state: e instanceof Error ? e.message : "Unknown error", markets: 0, entries: previous?.entries ?? [] };
    console.log(log.state);
  }
  const content = Buffer.from(JSON.stringify(log, null, 1)).toString("base64");
  const saved = await gh(LOG, { method: "PUT", body: JSON.stringify({ message: "robot check", content, sha, branch: "robot-log" }) });
  if (!saved.ok) console.log(`Log not saved (${saved.status}).`);
  await gh(`https://api.github.com/repos/${repo}/actions/workflows/robot.yml/enable`, { method: "PUT" }).catch(() => null);
  if (failed) process.exitCode = 1;
}
main().catch((e) => {
  console.log(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
