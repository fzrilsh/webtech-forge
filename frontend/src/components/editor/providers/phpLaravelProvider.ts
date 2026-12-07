import * as monaco from 'monaco-editor';

interface MethodSpec {
  label: string;
  insertText: string;
  detail: string;
  doc: string;
}

const ARROW_METHODS: MethodSpec[] = [
  { label: 'validate', insertText: 'validate([${1:\'field\'} => ${2:\'required\'}])', detail: 'array $rules', doc: 'Validasi input request dan kembalikan data tervalidasi.' },
  { label: 'input', insertText: 'input(\'${1:key}\', ${2:null})', detail: 'mixed', doc: 'Mengambil satu nilai input dari body atau query.' },
  { label: 'all', insertText: 'all()', detail: 'array', doc: 'Mengambil seluruh data input request.' },
  { label: 'user', insertText: 'user()', detail: 'User|null', doc: 'Mengambil pengguna yang sedang terautentikasi via token.' },
  { label: 'json', insertText: 'json([${1:\'status\' => \'success\'}], ${2:200})', detail: 'JsonResponse', doc: 'Mengembalikan respons HTTP dalam format JSON.' },
  { label: 'where', insertText: 'where(\'${1:column}\', ${2:$value})', detail: 'Builder', doc: 'Menambahkan kondisi WHERE pada query Eloquent.' },
  { label: 'with', insertText: 'with([\'${1:relation}\'])', detail: 'Builder', doc: 'Eager loading relasi untuk mencegah query berulang.' },
  { label: 'orderBy', insertText: 'orderBy(\'${1:id}\', \'${2:asc}\')', detail: 'Builder', doc: 'Mengurutkan hasil query berdasarkan kolom.' },
  { label: 'get', insertText: 'get()', detail: 'Collection', doc: 'Menjalankan query dan mengambil semua baris.' },
  { label: 'first', insertText: 'first()', detail: 'Model|null', doc: 'Mengambil satu baris pertama atau null.' },
  { label: 'find', insertText: 'find(${1:$id})', detail: 'Model|null', doc: 'Mencari record berdasarkan primary key.' },
  { label: 'findOrFail', insertText: 'findOrFail(${1:$id})', detail: 'Model', doc: 'Mencari record atau melempar 404 jika tidak ada.' },
  { label: 'create', insertText: 'create([${1}])', detail: 'Model', doc: 'Menyimpan baris baru ke database.' },
  { label: 'update', insertText: 'update([${1}])', detail: 'bool', doc: 'Memperbarui kolom pada model.' },
  { label: 'delete', insertText: 'delete()', detail: 'bool|null', doc: 'Menghapus record dari database.' },
  { label: 'save', insertText: 'save()', detail: 'bool', doc: 'Menyimpan perubahan properti model ke database.' },
  { label: 'createToken', insertText: 'createToken(\'${1:api}\')->plainTextToken', detail: 'NewAccessToken', doc: 'Membuat Sanctum API token untuk user.' },
  { label: 'middleware', insertText: 'middleware(\'${1:auth:sanctum}\')', detail: 'Route', doc: 'Memasang middleware proteksi pada route.' },
  { label: 'fails', insertText: 'fails()', detail: 'bool', doc: 'Mengecek apakah validasi Validator gagal.' },
  { label: 'errors', insertText: 'errors()', detail: 'MessageBag', doc: 'Mengambil daftar pesan error validasi per kolom.' },
  { label: 'validated', insertText: 'validated()', detail: 'array', doc: 'Mengambil data yang sudah lolos validasi.' },
  { label: 'hasOne', insertText: 'hasOne(${1:Profile}::class)', detail: 'HasOne', doc: 'Mendefinisikan relasi 1-ke-1 ke model anak.' },
  { label: 'hasMany', insertText: 'hasMany(${1:Score}::class)', detail: 'HasMany', doc: 'Mendefinisikan relasi 1-ke-banyak ke model anak.' },
  { label: 'belongsTo', insertText: 'belongsTo(${1:Student}::class)', detail: 'BelongsTo', doc: 'Mendefinisikan relasi balik ke model induk.' },
  { label: 'belongsToMany', insertText: 'belongsToMany(${1:Tag}::class, \'${2:article_tag}\')', detail: 'BelongsToMany', doc: 'Mendefinisikan relasi many-to-many melalui tabel pivot.' },
  { label: 'sync', insertText: 'sync(${1:$ids})', detail: 'array', doc: 'Menyinkronkan daftar ID pada tabel pivot relasi belongsToMany.' },
  { label: 'attach', insertText: 'attach(${1:$id})', detail: 'void', doc: 'Menambahkan baris baru pada tabel pivot.' },
  { label: 'detach', insertText: 'detach(${1:$id})', detail: 'int', doc: 'Menghapus relasi pada tabel pivot.' },
  { label: 'whereHas', insertText: 'whereHas(\'${1:relation}\', function ($q) use (${2:$val}) {\n    $q->where(\'${3:slug}\', ${2:$val});\n})', detail: 'Builder', doc: 'Menyaring data berdasarkan kondisi di tabel relasinya.' },
  { label: 'when', insertText: 'when(${1:$condition}, function ($q, $val) {\n    $q->where(\'${2:column}\', $val);\n})', detail: 'Builder', doc: 'Menambahkan filter query secara kondisional.' },
  { label: 'paginate', insertText: 'paginate(${1:5})', detail: 'LengthAwarePaginator', doc: 'Membagi hasil query ke beberapa halaman disertai meta pagination.' },
  { label: 'exists', insertText: 'exists()', detail: 'bool', doc: 'Mengecek apakah minimal ada satu record yang cocok.' },
  { label: 'increment', insertText: 'increment(\'${1:stock}\', ${2:1})', detail: 'int', doc: 'Menambah nilai kolom angka secara langsung di database.' },
  { label: 'decrement', insertText: 'decrement(\'${1:stock}\', ${2:1})', detail: 'int', doc: 'Mengurangi nilai kolom angka secara langsung di database.' },
  { label: 'load', insertText: 'load([\'${1:relation}\'])', detail: 'Model', doc: 'Memuat relasi pada instance model yang sudah diambil.' },
  { label: 'fresh', insertText: 'fresh()', detail: 'Model|null', doc: 'Mengambil ulang data terbaru model dari database.' },
  { label: 'currentAccessToken', insertText: 'currentAccessToken()', detail: 'PersonalAccessToken', doc: 'Mengambil token Sanctum yang sedang dipakai pada request ini.' },
  { label: 'file', insertText: 'file(\'${1:cover}\')', detail: 'UploadedFile|null', doc: 'Mengambil file yang diunggah lewat multipart/form-data.' },
  { label: 'store', insertText: 'store(\'${1:covers}\', \'${2:public}\')', detail: 'string|false', doc: 'Menyimpan file upload ke folder pada disk Storage Laravel.' },
  { label: 'integer', insertText: 'integer(\'${1:per_page}\', ${2:5})', detail: 'int', doc: 'Mengambil input request sebagai angka bulat dengan nilai default.' },
  { label: 'filled', insertText: 'filled(\'${1:search}\')', detail: 'bool', doc: 'Mengecek apakah field input tersedia dan tidak kosong.' },
];

const STATIC_METHODS: MethodSpec[] = [
  { label: 'get', insertText: 'get(\'/${1:path}\', [${2:Controller}::class, \'${3:index}\'])', detail: 'Route::get', doc: 'Mendaftarkan endpoint HTTP GET.' },
  { label: 'post', insertText: 'post(\'/${1:path}\', [${2:Controller}::class, \'${3:store}\'])', detail: 'Route::post', doc: 'Mendaftarkan endpoint HTTP POST.' },
  { label: 'put', insertText: 'put(\'/${1:path}/{id}\', [${2:Controller}::class, \'${3:update}\'])', detail: 'Route::put', doc: 'Mendaftarkan endpoint HTTP PUT.' },
  { label: 'delete', insertText: 'delete(\'/${1:path}/{id}\', [${2:Controller}::class, \'${3:destroy}\'])', detail: 'Route::delete', doc: 'Mendaftarkan endpoint HTTP DELETE.' },
  { label: 'middleware', insertText: 'middleware(\'${1:auth:sanctum}\')->group(function () {\n    ${2}\n});', detail: 'Route::middleware', doc: 'Mengelompokkan route terproteksi middleware.' },
  { label: 'make', insertText: 'make($request->all(), [\n    \'${1:field}\' => \'${2:required}\',\n])', detail: 'Validator::make', doc: 'Membuat instance Validator manual untuk respons JSON custom.' },
  { label: 'transaction', insertText: 'transaction(function () use (${1:$request}) {\n    ${2}\n})', detail: 'DB::transaction', doc: 'Menjalankan operasi database secara atomik (otomatis rollback jika error).' },
  { label: 'lockForUpdate', insertText: 'lockForUpdate()->findOrFail(${1:$id})', detail: 'Model::lockForUpdate', doc: 'Mengunci baris selama transaksi agar stok aman dari race condition.' },
  { label: 'check', insertText: 'check(${1:$plain}, ${2:$hashed})', detail: 'Hash::check', doc: 'Memeriksa kecocokan password plaintext dengan hash.' },
  { label: 'collection', insertText: 'collection(${1:$items})', detail: 'Resource::collection', doc: 'Memformat daftar model menggunakan JsonResource.' },
  { label: 'create', insertText: 'create([${1}])', detail: 'Model::create', doc: 'Membuat record baru pada model.' },
  { label: 'with', insertText: 'with([\'${1:relation}\'])', detail: 'Model::with', doc: 'Memuat relasi secara eager loading.' },
  { label: 'find', insertText: 'find(${1:$id})', detail: 'Model::find', doc: 'Mencari record berdasarkan ID.' },
  { label: 'where', insertText: 'where(\'${1:column}\', ${2:$value})', detail: 'Model::where', doc: 'Menyaring data model berdasarkan kondisi.' },
  { label: 'orderBy', insertText: 'orderBy(\'${1:id}\', \'${2:asc}\')', detail: 'Model::orderBy', doc: 'Mengurutkan hasil query model.' },
  { label: 'query', insertText: 'query()', detail: 'Model::query', doc: 'Memulai query builder Eloquent baru pada model.' },
  { label: 'whereHas', insertText: 'whereHas(\'${1:relation}\', fn ($q) => $q->where(\'${2:col}\', ${3:$val}))', detail: 'Model::whereHas', doc: 'Menyaring model yang memiliki relasi sesuai kondisi.' },
  { label: 'disk', insertText: 'disk(\'${1:public}\')', detail: 'Storage::disk', doc: 'Memilih disk penyimpanan Laravel (mis. public atau local).' },
  { label: 'url', insertText: 'url(${1:$path})', detail: 'Storage::url', doc: 'Menghasilkan URL publik untuk file yang tersimpan.' },
  { label: 'guard', insertText: 'guard(\'${1:admin}\')', detail: 'Auth::guard', doc: 'Memilih guard autentikasi tertentu sesuai config/auth.php.' },
];

const GLOBAL_HELPERS: MethodSpec[] = [
  { label: 'response()->json', insertText: 'response()->json([\n    \'status\' => \'${1:success}\',\n    \'data\' => ${2:[]},\n], ${3:200})', detail: 'Helper Laravel', doc: 'Mengembalikan respons JSON dengan HTTP status code.' },
  { label: 'Validator::make', insertText: 'Validator::make($request->all(), [\n    \'${1:title}\' => \'${2:required|string}\',\n])', detail: 'Illuminate\\Support\\Facades\\Validator', doc: 'Validasi request manual.' },
  { label: 'DB::transaction', insertText: 'DB::transaction(function () {\n    ${1}\n});', detail: 'Illuminate\\Support\\Facades\\DB', doc: 'Blok transaksi atomik database.' },
  { label: 'Route::get', insertText: 'Route::get(\'/${1:books}\', [${2:BookController}::class, \'${3:index}\']);', detail: 'Illuminate\\Support\\Facades\\Route', doc: 'Mendefinisikan route GET API.' },
  { label: 'Route::post', insertText: 'Route::post(\'/${1:books}\', [${2:BookController}::class, \'${3:store}\']);', detail: 'Illuminate\\Support\\Facades\\Route', doc: 'Mendefinisikan route POST API.' },
  { label: 'Route::put', insertText: 'Route::put(\'/${1:books}/{id}\', [${2:BookController}::class, \'${3:update}\']);', detail: 'Illuminate\\Support\\Facades\\Route', doc: 'Mendefinisikan route PUT API.' },
  { label: 'Route::middleware', insertText: 'Route::middleware(\'auth:sanctum\')->group(function () {\n    ${1}\n});', detail: 'Route Protection', doc: 'Melindungi route dengan Sanctum token.' },
  { label: 'Hash::check', insertText: 'Hash::check(${1:$request->password}, ${2:$user->password})', detail: 'Illuminate\\Support\\Facades\\Hash', doc: 'Verifikasi hash kata sandi.' },
  { label: 'Illuminate\\Http\\Request', insertText: 'Illuminate\\Http\\Request', detail: 'Namespace', doc: 'Objek HTTP Request Laravel.' },
  { label: 'Illuminate\\Http\\JsonResponse', insertText: 'Illuminate\\Http\\JsonResponse', detail: 'Namespace', doc: 'Tipe return JSON Response Laravel.' },
  { label: 'Illuminate\\Support\\Facades\\Route', insertText: 'Illuminate\\Support\\Facades\\Route', detail: 'Namespace', doc: 'Facade Routing Laravel.' },
  { label: 'Illuminate\\Support\\Facades\\DB', insertText: 'Illuminate\\Support\\Facades\\DB', detail: 'Namespace', doc: 'Facade Database Laravel.' },
  { label: 'Illuminate\\Support\\Facades\\Validator', insertText: 'Illuminate\\Support\\Facades\\Validator', detail: 'Namespace', doc: 'Facade Validator Laravel.' },
  { label: 'Illuminate\\Support\\Facades\\Hash', insertText: 'Illuminate\\Support\\Facades\\Hash', detail: 'Namespace', doc: 'Facade Hash Laravel.' },
  { label: 'Illuminate\\Support\\Facades\\Storage', insertText: 'Illuminate\\Support\\Facades\\Storage', detail: 'Namespace', doc: 'Facade Storage Laravel.' },
  { label: 'Laravel\\Sanctum\\HasApiTokens', insertText: 'Laravel\\Sanctum\\HasApiTokens', detail: 'Trait Sanctum', doc: 'Trait agar model User atau Admin bisa menerbitkan token Sanctum.' },
  { label: 'Storage::disk()->url', insertText: 'Storage::disk(\'public\')->url(${1:$path})', detail: 'Storage Helper', doc: 'Membuat URL akses publik untuk file di disk public.' },
  { label: 'Storage::disk()->delete', insertText: 'Storage::disk(\'public\')->delete(${1:$path})', detail: 'Storage Helper', doc: 'Menghapus file fisik dari disk public.' },
  { label: 'middleware auth:admin', insertText: 'Route::middleware(\'auth:${1:admin}\')->group(function () {\n    ${2}\n});', detail: 'Multi-Guard Route', doc: 'Melindungi route khusus guard entitas tertentu (mis. auth:user atau auth:admin).' },
];

const SIGNATURES: Record<string, { label: string; params: string[]; doc: string }> = {
  'json': { label: 'json(mixed $data = [], int $status = 200, array $headers = [])', params: ['$data', '$status', '$headers'], doc: 'Mengembalikan JsonResponse Laravel.' },
  'make': { label: 'Validator::make(array $data, array $rules, array $messages = [])', params: ['$data', '$rules', '$messages'], doc: 'Membuat validator untuk array input.' },
  'where': { label: 'where(string $column, mixed $operator = null, mixed $value = null)', params: ['$column', '$operator', '$value'], doc: 'Menambahkan klausa WHERE.' },
  'orderBy': { label: 'orderBy(string $column, string $direction = "asc")', params: ['$column', '$direction'], doc: 'Mengurutkan hasil query.' },
  'check': { label: 'Hash::check(string $value, string $hashedValue)', params: ['$value', '$hashedValue'], doc: 'Memeriksa kecocokan password.' },
  'str_pad': { label: 'str_pad(string $string, int $length, string $pad_string = " ", int $pad_type = STR_PAD_RIGHT)', params: ['$string', '$length', '$pad_string', '$pad_type'], doc: 'Menambahkan padding karakter (mis. STR_PAD_LEFT untuk 0001).' },
};

let phpRegistered = false;

export function registerPHPLaravelProvider(): void {
  if (phpRegistered) return;
  phpRegistered = true;

  monaco.languages.registerCompletionItemProvider('php', {
    triggerCharacters: ['>', ':', '$', '\\'],
    provideCompletionItems(model, position) {
      const lineUntilCursor = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
      const word = model.getWordUntilPosition(position);
      const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);

      // 1. After -> (method chaining)
      if (/->\w*$/.test(lineUntilCursor)) {
        return {
          suggestions: ARROW_METHODS.map((m) => ({
            label: m.label,
            kind: monaco.languages.CompletionItemKind.Method,
            insertText: m.insertText,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            detail: m.detail,
            documentation: m.doc,
            range,
          })),
        };
      }

      // 2. After :: (static method calls)
      if (/::\w*$/.test(lineUntilCursor)) {
        return {
          suggestions: STATIC_METHODS.map((m) => ({
            label: m.label,
            kind: monaco.languages.CompletionItemKind.Function,
            insertText: m.insertText,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            detail: m.detail,
            documentation: m.doc,
            range,
          })),
        };
      }

      // 3. Buffer-aware $variables and local functions
      const text = model.getValue();
      const varMatches = new Set<string>(['$request', '$this']);
      const reVar = /\$[a-zA-Z_][a-zA-Z0-9_]*/g;
      let match: RegExpExecArray | null;
      while ((match = reVar.exec(text)) !== null) {
        varMatches.add(match[0]);
      }

      const fnMatches = new Set<string>();
      const reFn = /\bfunction\s+([a-zA-Z_][a-zA-Z0-9_]*)/g;
      while ((match = reFn.exec(text)) !== null) {
        fnMatches.add(match[1]);
      }

      const suggestions: monaco.languages.CompletionItem[] = [];

      // Check if typing a $variable
      const dollarMatch = lineUntilCursor.match(/(\$[a-zA-Z0-9_]*)$/);
      const varRange = dollarMatch
        ? new monaco.Range(position.lineNumber, position.column - dollarMatch[1].length, position.lineNumber, position.column)
        : range;

      for (const v of varMatches) {
        suggestions.push({
          label: v,
          kind: monaco.languages.CompletionItemKind.Variable,
          insertText: v,
          detail: 'Variabel Lokal',
          range: varRange,
        });
      }

      for (const fn of fnMatches) {
        suggestions.push({
          label: fn,
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: fn + '()',
          detail: 'Fungsi di file ini',
          range,
        });
      }

      for (const h of GLOBAL_HELPERS) {
        suggestions.push({
          label: h.label,
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: h.insertText,
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: h.detail,
          documentation: h.doc,
          range,
        });
      }

      return { suggestions };
    },
  });

  monaco.languages.registerSignatureHelpProvider('php', {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp(model, position) {
      const before = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
      const callMatch = before.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^()]*)$/);
      if (!callMatch) return null;

      const fnName = callMatch[1];
      const sig = SIGNATURES[fnName];
      if (!sig) return null;

      const commaCount = (callMatch[2].match(/,/g) || []).length;
      return {
        value: {
          signatures: [
            {
              label: sig.label,
              documentation: sig.doc,
              parameters: sig.params.map((p) => ({ label: p })),
            },
          ],
          activeSignature: 0,
          activeParameter: Math.min(commaCount, sig.params.length - 1),
        },
        dispose: () => {},
      };
    },
  });

  monaco.languages.registerHoverProvider('php', {
    provideHover(model, position) {
      const word = model.getWordAtPosition(position);
      if (!word) return null;
      const spec = [...ARROW_METHODS, ...STATIC_METHODS].find((m) => m.label === word.word);
      if (!spec) return null;
      return {
        contents: [
          { value: `**${spec.label}** (${spec.detail})` },
          { value: spec.doc },
        ],
      };
    },
  });
}
