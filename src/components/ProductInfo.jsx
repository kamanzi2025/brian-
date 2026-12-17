import { partNumber, fitment, description, NO_PART_NUMBER } from '../utils/productInfo'

/**
 * Name + part number + description/fitment for one product.
 * Text wraps instead of truncating so similar parts can be told apart.
 */
export function ProductInfo({ product, fallbackName = 'Unknown product', compact = false }) {
  const pn = partNumber(product)
  const desc = description(product)
  const fit = fitment(product)

  return (
    <div className="min-w-0 break-words">
      <p className={`font-semibold text-gray-800 ${compact ? 'text-sm' : ''}`}>
        {product?.name ?? fallbackName}
      </p>
      <p className="mt-0.5 text-xs">
        {pn ? (
          <span className="font-mono font-bold text-gray-700 bg-gray-100 rounded px-1.5 py-0.5 break-all">
            {pn}
          </span>
        ) : (
          <span className="italic text-gray-500">{NO_PART_NUMBER}</span>
        )}
        {product?.oem_number && (
          <span className="ml-2 text-gray-500 break-all">OEM: {product.oem_number}</span>
        )}
      </p>
      {desc && <p className="text-xs text-gray-600 mt-0.5 whitespace-pre-line">{desc}</p>}
      {fit && <p className="text-xs text-gray-500 mt-0.5">Fits: {fit}</p>}
    </div>
  )
}
