<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            // Kembalikan id, order_code, quantity, total_price, member {id, name}, book {id, title}
        ];
    }
}
